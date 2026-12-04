/**
 * Main modal factory for ModalKit
 */

import type {
  Modal,
  ModalConfig,
  ModalState,
  ModalInternal,
  AnimationState,
  PortalProps,
  OverlayProps,
  ContainerProps,
  ContentProps,
  TitleProps,
  DescriptionProps,
  CloseButtonProps,
  TriggerProps,
  FocusTrap,
} from '../types'

import { mergeConfig, assignConfig, DEFAULT_CONFIG } from './config'
import { createInitialState, createStateManager, shouldBeMounted } from './state'
import { stackInternal, calculateZIndex, modalStack } from './stack'
import { createFocusTrap } from '../features/focus-trap'
import { scrollLock } from '../features/scroll-lock'
import { createAnimationController } from '../features/animation'
import { createKeyboardHandler } from '../features/keyboard'
import { getPortalContainer } from '../features/portal'
import { generateId, createModalIds } from '../utils/id'
import { contains as domContains, isBrowser } from '../utils/dom'
import { reportCallbackError } from '../utils/events'
import {
  captureFocus,
  restoreFocusState,
  focusElement,
  getActiveElement,
  getFirstFocusable,
  getLastFocusable,
  type FocusState,
} from '../utils/focus'

/**
 * Create a new modal instance
 */
export function createModal(userConfig?: ModalConfig): Modal {
  // Merge config with defaults
  const config = mergeConfig(userConfig)

  // Errors of user callbacks during an open/close/destroy call: the call
  // finishes its own bookkeeping, then throws the first one to its caller.
  // Outside such a call (a timer, an event) they are reported.
  let callbackErrors: unknown[] | null = null

  function collectError(label: string, error: unknown): void {
    if (callbackErrors) callbackErrors.push(error)
    else reportCallbackError(label, error)
  }

  function callUser<A extends unknown[]>(
    label: string,
    callback: ((...args: A) => void) | undefined,
    ...args: A
  ): void {
    if (!callback) return
    try {
      callback(...args)
    } catch (error) {
      collectError(label, error)
    }
  }

  function transition(run: () => void): void {
    if (callbackErrors) {
      run()
      return
    }
    const errors: unknown[] = []
    callbackErrors = errors
    try {
      run()
    } finally {
      callbackErrors = null
    }
    if (errors.length > 0) throw errors[0]
  }

  // An open or close started by the user's click or key: nobody can catch
  // the error of a callback it runs, so it is reported
  function fromEvent(action: () => void): void {
    try {
      action()
    } catch (error) {
      reportCallbackError('a modal callback', error)
    }
  }

  // Generate IDs
  const baseId = config.id ?? generateId('modal')
  const ids = createModalIds(baseId)

  // Initialize state
  const initialOpen = config.open ?? config.defaultOpen ?? false
  const stateManager = createStateManager(createInitialState(false))

  // Animation controller. `animated`, the duration and the callbacks are read
  // when the modal opens or closes, so setConfig() applies to the next transition.
  const animationController = createAnimationController({
    duration: () => config.animationDuration ?? DEFAULT_CONFIG.animationDuration,
    onStateChange: (animationState) => {
      stateManager.setState({
        animationState,
        mounted: shouldBeMounted(stateManager.getState().open, animationState),
      })
    },
    onAnimationStart: (type) => callUser('onAnimationStart', config.onAnimationStart, type),
    onAnimationEnd: (type) => callUser('onAnimationEnd', config.onAnimationEnd, type),
  })

  // Ids passed to getTitleProps()/getDescriptionProps(), referenced by
  // getContentProps() unless ariaLabelledBy/ariaDescribedBy are configured
  let titleId = ids.titleId
  let descriptionId = ids.descriptionId

  // Focus trap (created lazily)
  let focusTrap: FocusTrap | null = null
  let trapContainer: HTMLElement | null = null
  let contentElement: HTMLElement | null = null
  let overlayElement: HTMLElement | null = null
  let containerElement: HTMLElement | null = null
  let lastOverlayClick: MouseEvent | null = null
  // The last press began or ended inside the content (e.g. selecting text):
  // the browser then fires the click on the backdrop container (the common
  // ancestor of the press and release targets), which is not a backdrop click
  let pressStartedInContent = false
  let pressEndedInContent = false

  // Per-instance side effects of being open
  let savedFocus: FocusState | null = null
  let scrollLocked = false
  let pendingFrame: number | null = null
  let openedWithoutDom = false
  // getDescriptionProps() was called: a description is rendered
  let descriptionRegistered = false

  // Keyboard handler (reads config on every key press so setConfig applies)
  const handleKeyDown = createKeyboardHandler({
    closeOnEscape: () => config.closeOnEscape ?? DEFAULT_CONFIG.closeOnEscape,
    onEscapeKeyDown: (event) => callUser('onEscapeKeyDown', config.onEscapeKeyDown, event),
    onClose: () => fromEvent(close),
    isTopMost: () => stateManager.getState().isTopMost,
  })

  // ============ INTERNAL METHODS ============

  function resolveElement(
    ref: HTMLElement | (() => HTMLElement | null) | null | undefined
  ): HTMLElement | null {
    if (!ref) return null
    if (typeof ref === 'function') return ref()
    return ref
  }

  function handleDocumentMouseDown(e: MouseEvent): void {
    pressStartedInContent = domContains(contentElement, e.target as Element | null)
    pressEndedInContent = false
    // A press on the backdrop of a modal that traps focus must not move focus
    // to the page (Escape and the trap work while focus is in the content).
    // Only the default action is prevented: the click still reaches the backdrop
    if (
      config.trapFocus &&
      stateManager.getState().isTopMost &&
      e.target !== null &&
      (e.target === overlayElement || e.target === containerElement)
    ) {
      e.preventDefault()
    }
  }

  function handleDocumentMouseUp(e: MouseEvent): void {
    pressEndedInContent = domContains(contentElement, e.target as Element | null)
  }

  function watchPresses(watch: boolean): void {
    pressStartedInContent = false
    pressEndedInContent = false
    if (!isBrowser()) return
    if (watch) {
      document.addEventListener('mousedown', handleDocumentMouseDown, true)
      document.addEventListener('mouseup', handleDocumentMouseUp, true)
    } else {
      document.removeEventListener('mousedown', handleDocumentMouseDown, true)
      document.removeEventListener('mouseup', handleDocumentMouseUp, true)
    }
  }

  /**
   * A modal on top whose focus return target lives inside this closing modal
   * returns focus to where this modal would have returned it instead
   */
  function inheritFocusReturn(state: FocusState | null, closingContent: HTMLElement | null): void {
    if (savedFocus?.element && domContains(closingContent, savedFocus.element)) {
      savedFocus = state
    }
  }

  /**
   * Point the mounted content at the registered description when the content
   * props were read before getDescriptionProps() (e.g. the content element is
   * rendered before its children) and the description is rendered inside it
   */
  function linkDescription(element: HTMLElement): void {
    if (
      !descriptionRegistered ||
      config.ariaDescribedBy ||
      element.hasAttribute('aria-describedby')
    ) {
      return
    }
    const description = element.ownerDocument.getElementById(descriptionId)
    if (description && element.contains(description)) {
      element.setAttribute('aria-describedby', descriptionId)
    }
  }

  function cancelPendingFrame(): void {
    if (pendingFrame !== null) {
      cancelAnimationFrame(pendingFrame)
      pendingFrame = null
    }
  }

  function teardownFocusTrap(): void {
    cancelPendingFrame()
    if (focusTrap) {
      focusTrap.deactivate()
      focusTrap = null
      trapContainer = null
    }
  }

  /**
   * Trap and/or move focus into the mounted content of an open modal
   */
  function activateFocus(): void {
    pendingFrame = null
    const element = contentElement
    if (!element || !isOpen()) return

    if (config.trapFocus) {
      // Content element was replaced: re-create the trap around the new one
      if (focusTrap && trapContainer !== element) {
        focusTrap.deactivate()
        focusTrap = null
      }

      if (!focusTrap) {
        focusTrap = createFocusTrap({
          container: element,
          initialFocus: config.autoFocus ? () => resolveElement(config.initialFocusRef) : false,
          // The modal restores focus itself (honouring restoreFocus)
          returnFocusOnDeactivate: false,
          escapeDeactivates: false, // We handle escape ourselves
          clickOutsideDeactivates: false,
          // Overlay clicks must reach the overlay (closeOnOverlayClick)
          allowOutsideClick: true,
        })
        trapContainer = element
      }

      if (!focusTrap.isActive()) {
        focusTrap.activate()
      }
    } else if (config.autoFocus) {
      focusElement(
        resolveElement(config.initialFocusRef) ?? getFirstFocusable(element) ?? element,
        { preventScroll: true }
      )
    }
  }

  function scheduleFocus(): void {
    cancelPendingFrame()
    // Delay to ensure the content (and its children) are in the DOM
    pendingFrame = requestAnimationFrame(activateFocus)
  }

  /**
   * Close other open modals according to the stacking options
   */
  function closeConflictingModals(): void {
    const others = modalStack
      .getAll()
      .filter((other) => other !== modal)
      .reverse()

    for (const other of others) {
      if (config.stackable === false || other.getConfig().closeOnStackedOpen) {
        try {
          other.close()
        } catch (error) {
          collectError('onClose', error)
        }
      }
    }
  }

  /**
   * Side effects of being open that need a DOM: stack membership, document
   * listeners, scroll lock and focus
   */
  function attachOpenEffects(): void {
    watchPresses(true)

    // Add to stack
    stackInternal.push(modal)

    // Lock scroll (only this instance's own lock is released on close)
    if (config.preventScroll && !scrollLocked) {
      scrollLock.lock()
      scrollLocked = scrollLock.isLocked()
    }

    // Content may already be mounted (e.g. rendered while closed)
    if (contentElement) {
      scheduleFocus()
    }
  }

  /**
   * A modal opened without a DOM (server) attaches its side effects on first
   * use in the browser: when its content mounts or open() is called
   */
  function attachDeferredOpen(): void {
    if (!openedWithoutDom || !isBrowser()) return
    openedWithoutDom = false
    closeConflictingModals()
    savedFocus = config.restoreFocus ? captureFocus() : null
    attachOpenEffects()
  }

  function handleOpen(silent: boolean = false): void {
    const state = stateManager.getState()
    if (state.open) {
      attachDeferredOpen()
      return
    }

    const hasDom = isBrowser()
    if (hasDom) {
      closeConflictingModals()
    }

    // Save focus before opening
    savedFocus = config.restoreFocus ? captureFocus() : null

    // Update state
    stateManager.setState({ open: true, mounted: true })

    // Start animation
    if (config.animated && !silent) {
      animationController.startEnter()
    } else {
      // Cancel a pending exit animation without reporting its states
      animationController.destroy()
      stateManager.setState({ animationState: 'entered' })
    }

    // Without a DOM (server) the modal is only marked open: it must not
    // enter the global stack, which would outlive the request
    if (hasDom) {
      attachOpenEffects()
    } else {
      openedWithoutDom = true
    }

    // Callbacks
    if (!silent) {
      callUser('onOpen', config.onOpen)
      callUser('onOpenChange', config.onOpenChange, true)
    }

    // Focus trap is otherwise activated when content is mounted
    // (via ref callback in getContentProps)
  }

  function handleClose(): void {
    const state = stateManager.getState()
    if (!state.open) return

    // Update state
    stateManager.setState({ open: false })
    watchPresses(false)
    openedWithoutDom = false

    // Start animation
    if (config.animated) {
      animationController.startExit()
    } else {
      // Cancel a pending enter animation without reporting its states
      animationController.destroy()
      stateManager.setState({ animationState: 'idle', mounted: false })
    }

    // Remove from stack
    stackInternal.remove(modal)

    // Deactivate focus trap
    teardownFocusTrap()

    // Unlock scroll
    if (scrollLocked) {
      scrollLocked = false
      scrollLock.unlock()
    }

    // Restore focus (unless focus now belongs to another open modal)
    const saved = savedFocus
    savedFocus = null
    if (config.restoreFocus) {
      const top = modalStack.getTopMost()
      const focusOwnedByOtherModal =
        top !== null && top !== modal && top.contains(getActiveElement())

      if (!focusOwnedByOtherModal) {
        const finalFocus = resolveElement(config.finalFocusRef)
        if (finalFocus) {
          focusElement(finalFocus)
        } else {
          restoreFocusState(saved)
        }
      } else {
        // Closed out of order: the modals still open must not return focus
        // into this one (it is going away), but to where this one would have
        for (const other of modalStack.getAll() as ModalInternal[]) {
          other._inheritFocusReturn(saved, contentElement)
        }
      }
    }

    // Callbacks
    callUser('onClose', config.onClose)
    callUser('onOpenChange', config.onOpenChange, false)
  }

  function handleOverlayClick(e: MouseEvent): void {
    // Only close if clicking directly on overlay/container, not content
    const target = e.target as HTMLElement
    const isOverlay = target === overlayElement || target === containerElement

    if (!isOverlay) return

    // The overlay and container both carry this handler and are usually
    // nested, so one click bubbles through both: handle each event once
    if (e === lastOverlayClick) return
    lastOverlayClick = e

    if (pressStartedInContent || pressEndedInContent) {
      pressStartedInContent = false
      pressEndedInContent = false
      return
    }

    callUser('onOverlayClick', config.onOverlayClick, e)

    if (config.closeOnOverlayClick && !e.defaultPrevented) {
      fromEvent(close)
    }
  }

  // ============ PUBLIC API ============

  function isOpen(): boolean {
    return stateManager.getState().open
  }

  function isMounted(): boolean {
    return stateManager.getState().mounted
  }

  function getState(): ModalState {
    return stateManager.getState()
  }

  function subscribe(callback: (state: ModalState) => void): () => void {
    return stateManager.subscribe(callback)
  }

  function open(): void {
    transition(() => handleOpen())
  }

  function close(): void {
    transition(handleClose)
  }

  function toggle(): void {
    if (isOpen()) {
      close()
    } else {
      open()
    }
  }

  function getStackOrder(): number {
    return stateManager.getState().stackOrder
  }

  function isTopMost(): boolean {
    return stateManager.getState().isTopMost
  }

  function isAnimating(): boolean {
    return animationController.isAnimating()
  }

  function getAnimationState(): AnimationState {
    return stateManager.getState().animationState
  }

  function focusFirst(): void {
    if (!contentElement) return
    const first = getFirstFocusable(contentElement)
    if (first) focusElement(first)
  }

  function focusLast(): void {
    if (!contentElement) return
    const last = getLastFocusable(contentElement)
    if (last) focusElement(last)
  }

  function contains(element: Element | null): boolean {
    return domContains(contentElement, element)
  }

  function getPortalTarget(): HTMLElement {
    return getPortalContainer(config.portalTarget)
  }

  // ============ PROPS GETTERS ============

  function getPortalProps(): PortalProps {
    return {
      'data-modalkit-portal': '',
      'data-state': getAnimationState(),
    }
  }

  function getOverlayProps(): OverlayProps {
    const state = getState()
    const zIndex = calculateZIndex(state.stackOrder)

    return {
      ref: (el) => {
        overlayElement = el
      },
      'data-modalkit-overlay': '',
      'data-state': state.animationState,
      style: {
        position: 'fixed',
        inset: '0',
        zIndex,
      },
      onClick: handleOverlayClick,
    }
  }

  function getContainerProps(): ContainerProps {
    const state = getState()
    const zIndex = calculateZIndex(state.stackOrder) + 1
    const scrollBehavior = config.scrollBehavior ?? DEFAULT_CONFIG.scrollBehavior

    return {
      ref: (el) => {
        containerElement = el
      },
      'data-modalkit-container': '',
      'data-state': state.animationState,
      style: {
        position: 'fixed',
        inset: '0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex,
        overflow: scrollBehavior === 'inside' ? 'auto' : 'hidden',
      },
      onClick: handleOverlayClick,
    }
  }

  function getContentProps(): ContentProps {
    const state = getState()

    const props: ContentProps = {
      ref: (el) => {
        const changed = el !== contentElement
        contentElement = el
        if (el) {
          linkDescription(el)
          attachDeferredOpen()
        }

        // Trap / move focus once content is mounted while open
        if (el && changed && isOpen()) {
          scheduleFocus()
        }
      },
      role: config.role ?? DEFAULT_CONFIG.role,
      'aria-modal': true,
      'data-modalkit-content': '',
      'data-state': state.animationState,
      tabIndex: -1,
      onKeyDown: handleKeyDown,
    }

    // Add aria attributes
    if (config.ariaLabel) {
      props['aria-label'] = config.ariaLabel
    } else if (config.ariaLabelledBy) {
      props['aria-labelledby'] = config.ariaLabelledBy
    } else {
      // Default to the title id (custom id from getTitleProps(id) included)
      props['aria-labelledby'] = titleId
    }

    if (config.ariaDescribedBy) {
      props['aria-describedby'] = config.ariaDescribedBy
    } else if (descriptionRegistered) {
      // Only reference a description that is rendered (getDescriptionProps)
      props['aria-describedby'] = descriptionId
    }

    return props
  }

  function getTitleProps(customId?: string): TitleProps {
    titleId = customId ?? ids.titleId
    return {
      id: titleId,
      'data-modalkit-title': '',
    }
  }

  function getDescriptionProps(customId?: string): DescriptionProps {
    descriptionId = customId ?? ids.descriptionId
    descriptionRegistered = true
    // The content props may have been read (and applied) before this call
    if (contentElement) {
      linkDescription(contentElement)
    }
    return {
      id: descriptionId,
      'data-modalkit-description': '',
    }
  }

  function getCloseButtonProps(): CloseButtonProps {
    return {
      type: 'button',
      'aria-label': 'Close',
      'data-modalkit-close': '',
      onClick: () => fromEvent(close),
    }
  }

  function getTriggerProps(): TriggerProps {
    return {
      type: 'button',
      'aria-haspopup': 'dialog',
      'aria-expanded': isOpen(),
      'data-modalkit-trigger': '',
      onClick: () => fromEvent(open),
    }
  }

  function getConfig(): ModalConfig {
    return { ...config }
  }

  function setConfig(newConfig: Partial<ModalConfig>): void {
    assignConfig(config, newConfig)
  }

  function destroy(): void {
    transition(teardown)
  }

  function teardown(): void {
    if (isOpen()) {
      close()
    }
    teardownFocusTrap()
    animationController.destroy()
    // Pending exit animations are cancelled: report the final state
    stateManager.setState({ animationState: 'idle', mounted: false })
    contentElement = null
    overlayElement = null
    containerElement = null
    lastOverlayClick = null
  }

  // ============ INTERNAL INTERFACE ============

  const modal: ModalInternal = {
    // Public API
    isOpen,
    isMounted,
    getState,
    subscribe,
    open,
    close,
    toggle,
    getStackOrder,
    isTopMost,
    isAnimating,
    getAnimationState,
    focusFirst,
    focusLast,
    contains,
    getPortalTarget,
    getPortalProps,
    getOverlayProps,
    getContainerProps,
    getContentProps,
    getTitleProps,
    getDescriptionProps,
    getCloseButtonProps,
    getTriggerProps,
    getConfig,
    setConfig,
    destroy,

    // Internal API
    _id: baseId,
    _getTitleId: () => ids.titleId,
    _getDescriptionId: () => ids.descriptionId,
    _setStackOrder: (order) => stateManager.setState({ stackOrder: order }),
    _setIsTopMost: (isTop) => stateManager.setState({ isTopMost: isTop }),
    _getContentElement: () => contentElement,
    _handleOverlayClick: handleOverlayClick,
    _handleKeyDown: handleKeyDown,
    _openSilently: () => handleOpen(true),
    _inheritFocusReturn: inheritFocusReturn,
  }

  // Open if defaultOpen is true (stack, scroll lock and focus bookkeeping
  // apply, but onOpen/onOpenChange are not called for the initial state)
  if (initialOpen) {
    handleOpen(true)
  }

  return modal
}
