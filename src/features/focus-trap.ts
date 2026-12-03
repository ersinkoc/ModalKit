/**
 * Focus trap implementation for ModalKit
 */

import type { FocusTrap, FocusTrapConfig } from '../types'
import {
  getFocusableElements,
  getFirstFocusable,
  getLastFocusable,
  focusElement,
  getActiveElement,
  captureFocus,
  restoreFocusState,
  containsComposed,
  type FocusState,
} from '../utils/focus'

/**
 * Internal handle used by the shared trap stack
 */
interface TrapHandle {
  suspend(): void
  resume(): void
}

/**
 * Active traps, bottom to top. Only the top-most trap handles keyboard,
 * focus and click events; the others are suspended until it deactivates, so
 * nested modals do not fight over focus.
 */
const trapStack: TrapHandle[] = []

/**
 * Create a focus trap instance
 */
export function createFocusTrap(config: FocusTrapConfig): FocusTrap {
  const {
    container,
    initialFocus,
    fallbackFocus,
    returnFocus,
    returnFocusOnDeactivate = true,
    escapeDeactivates = true,
    clickOutsideDeactivates = false,
    allowOutsideClick = false,
    onActivate,
    onDeactivate,
  } = config

  let active = false
  let paused = false
  let suspended = false // Paused by a trap activated on top of this one
  let focusing = false // Guard against re-entrancy in handleFocusIn
  let savedFocus: FocusState | null = null

  const handle: TrapHandle = {
    suspend() {
      suspended = true
    },
    resume() {
      suspended = false
    },
  }

  function isHandling(): boolean {
    return active && !paused && !suspended
  }

  // Resolve element from ref
  function resolveElement(
    ref: HTMLElement | (() => HTMLElement | null) | null | undefined | false
  ): HTMLElement | null {
    if (!ref) return null
    if (typeof ref === 'function') return ref()
    return ref
  }

  function isInside(node: Node | null): boolean {
    return containsComposed(container, node)
  }

  // Handle Tab key navigation
  function handleKeyDown(event: KeyboardEvent): void {
    if (!isHandling()) return
    if (event.key !== 'Tab') return

    const focusables = getFocusableElements(container)
    if (focusables.length === 0) {
      // Nothing to tab to: keep focus on the container
      event.preventDefault()
      focusElement(container)
      return
    }

    const firstFocusable = focusables[0]
    const lastFocusable = focusables[focusables.length - 1]
    const activeElement = getActiveElement()
    const outside = !isInside(activeElement)

    // Handle Shift+Tab (backwards)
    if (event.shiftKey) {
      if (activeElement === firstFocusable || activeElement === container || outside) {
        event.preventDefault()
        focusElement(lastFocusable)
      }
    } else {
      // Handle Tab (forwards)
      if (activeElement === lastFocusable || outside) {
        event.preventDefault()
        focusElement(firstFocusable)
      }
    }
  }

  // Handle Escape key
  function handleEscapeKey(event: KeyboardEvent): void {
    if (!isHandling()) return
    // An Escape that cancels an IME composition belongs to the IME
    if (event.key !== 'Escape' || event.isComposing) return

    if (escapeDeactivates) {
      event.preventDefault()
      deactivate()
    }
  }

  // Handle clicks outside the container
  function handleClick(event: MouseEvent): void {
    if (!isHandling()) return

    const target = event.target as Node
    if (!isInside(target)) {
      // Check if outside click is allowed
      const shouldAllowClick =
        typeof allowOutsideClick === 'function' ? allowOutsideClick(event) : allowOutsideClick

      if (!shouldAllowClick) {
        event.preventDefault()
        event.stopPropagation()
      }

      if (clickOutsideDeactivates) {
        deactivate()
      }
    }
  }

  // Handle focus leaving the container
  function handleFocusIn(event: FocusEvent): void {
    if (!isHandling() || focusing) return

    const target = event.target as Node
    if (!isInside(target)) {
      // Focus has left the trap (e.g. tabbing out of an iframe, whose key
      // events never reach this document): bring it back, to the end of the
      // trap when focus went backwards to an element before the container
      focusing = true
      const position = container.compareDocumentPosition(target)
      const backwards =
        !(position & Node.DOCUMENT_POSITION_DISCONNECTED) &&
        Boolean(position & Node.DOCUMENT_POSITION_PRECEDING)
      const next = backwards ? getLastFocusable(container) : getFirstFocusable(container)
      // Fallback to container itself
      focusElement(next ?? container)
      focusing = false
    }
  }

  function activate(): void {
    if (active) return

    // Save current focus for restoration
    savedFocus = captureFocus()

    active = true
    paused = false
    suspended = false

    // Suspend the trap below (nested modals)
    const below = trapStack[trapStack.length - 1]
    below?.suspend()
    trapStack.push(handle)

    // Add event listeners
    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('keydown', handleEscapeKey, true)
    document.addEventListener('click', handleClick, true)
    document.addEventListener('focusin', handleFocusIn, true)

    // Make container focusable as fallback
    if (!container.hasAttribute('tabindex')) {
      container.setAttribute('tabindex', '-1')
    }

    // Set initial focus (initialFocus: false keeps the current focus when it
    // is inside the trap, otherwise focuses the container itself)
    if (initialFocus === false) {
      if (!isInside(getActiveElement())) {
        focusElement(container, { preventScroll: true })
      }
    } else {
      const elementToFocus =
        resolveElement(initialFocus) ??
        resolveElement(fallbackFocus) ??
        getFirstFocusable(container) ??
        container

      focusElement(elementToFocus, { preventScroll: true })
    }

    onActivate?.()
  }

  function deactivate(): void {
    if (!active) return

    active = false
    paused = false
    suspended = false

    // Leave the trap stack and resume the trap below if this was on top
    const index = trapStack.indexOf(handle)
    if (index !== -1) {
      const wasTop = index === trapStack.length - 1
      trapStack.splice(index, 1)
      if (wasTop) {
        trapStack[trapStack.length - 1]?.resume()
      }
    }

    // Remove event listeners
    document.removeEventListener('keydown', handleKeyDown, true)
    document.removeEventListener('keydown', handleEscapeKey, true)
    document.removeEventListener('click', handleClick, true)
    document.removeEventListener('focusin', handleFocusIn, true)

    // Restore focus
    const saved = savedFocus
    savedFocus = null
    if (returnFocusOnDeactivate) {
      const returnElement = resolveElement(returnFocus)
      if (returnElement) {
        focusElement(returnElement, { preventScroll: true })
      } else {
        restoreFocusState(saved, true)
      }
    }

    onDeactivate?.()
  }

  function pause(): void {
    if (!active) return
    paused = true
  }

  function unpause(): void {
    if (!active) return
    paused = false
  }

  function isActive(): boolean {
    return active
  }

  function isPaused(): boolean {
    return paused
  }

  return {
    activate,
    deactivate,
    pause,
    unpause,
    isActive,
    isPaused,
  }
}
