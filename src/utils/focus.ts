/**
 * Focus utility functions for ModalKit
 */

/**
 * Selector for candidate tab stops. Candidates are filtered further by
 * {@link isFocusable} (disabled, inert, hidden and negative tabindex).
 */
export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'embed',
  'object',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]:not([contenteditable="false"])',
  'audio[controls]',
  'video[controls]',
  'details > summary:first-of-type',
].join(',')

const DISABLEABLE = /^(BUTTON|INPUT|SELECT|TEXTAREA|OPTGROUP|OPTION|FIELDSET)$/

/**
 * Check if an element is visible
 */
function isVisible(element: HTMLElement): boolean {
  // Check if element is hidden
  if (
    element.offsetWidth === 0 &&
    element.offsetHeight === 0 &&
    element.getClientRects().length === 0
  ) {
    return false
  }

  // Check computed styles
  const style = getComputedStyle(element)
  if (style.visibility === 'hidden' || style.display === 'none') {
    return false
  }

  return true
}

/**
 * Whether a form control is disabled, including through a disabled
 * `<fieldset>` ancestor (except inside that fieldset's first `<legend>`).
 */
function isDisabled(element: HTMLElement): boolean {
  if (!DISABLEABLE.test(element.tagName)) return false
  if (element.hasAttribute('disabled')) return true

  let fieldset = element.parentElement?.closest('fieldset[disabled]') ?? null
  while (fieldset) {
    const legend = Array.from(fieldset.children).find(
      (child) => child.tagName === 'LEGEND'
    )
    if (!legend || !legend.contains(element)) return true
    fieldset = fieldset.parentElement?.closest('fieldset[disabled]') ?? null
  }
  return false
}

/**
 * Whether the element (or an ancestor, across shadow roots) is `inert` or
 * uses the `hidden` attribute.
 */
function isInertOrHidden(element: Element): boolean {
  let node: Node | null = element
  while (node) {
    if (node instanceof Element) {
      if (node.hasAttribute('inert')) return true
      if (node.hasAttribute('hidden') && node.getAttribute('hidden') !== 'until-found') {
        return true
      }
    }
    node = getComposedParent(node)
  }
  return false
}

/**
 * Parent node that crosses shadow-root boundaries (shadow root -> host).
 */
function getComposedParent(node: Node): Node | null {
  if (node.parentNode) {
    const parent = node.parentNode
    // A ShadowRoot is a DocumentFragment with a host
    if (parent.nodeType === 11 && (parent as ShadowRoot).host) {
      return (parent as ShadowRoot).host
    }
    return parent
  }
  return null
}

/**
 * `container.contains(node)` that also counts nodes inside shadow roots
 * hosted within the container.
 */
export function containsComposed(
  container: Node | null,
  node: Node | null
): boolean {
  if (!container || !node) return false
  let current: Node | null = node
  while (current) {
    if (current === container) return true
    current = getComposedParent(current)
  }
  return false
}

/**
 * Check if an element is a tab stop: matches the candidate selector, is not
 * disabled (directly or via a disabled fieldset), has no negative tabindex,
 * is not inside an `inert`/`hidden` subtree and is visible.
 */
export function isFocusable(element: Element): boolean {
  if (!(element instanceof HTMLElement)) return false
  if (!element.matches(FOCUSABLE_SELECTOR)) return false
  const tabIndexAttr = element.getAttribute('tabindex')
  if (tabIndexAttr !== null && parseInt(tabIndexAttr, 10) < 0) return false
  if (isDisabled(element)) return false
  if (isInertOrHidden(element)) return false
  if (!isVisible(element)) return false

  return true
}

/**
 * Get all focusable elements within a container
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const elements = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  return Array.from(elements).filter(isFocusable)
}

/**
 * Get the first focusable element in a container
 */
export function getFirstFocusable(container: HTMLElement): HTMLElement | null {
  const focusables = getFocusableElements(container)
  return focusables[0] ?? null
}

/**
 * Get the last focusable element in a container
 */
export function getLastFocusable(container: HTMLElement): HTMLElement | null {
  const focusables = getFocusableElements(container)
  return focusables[focusables.length - 1] ?? null
}

/**
 * Get the currently focused element
 */
export function getActiveElement(
  doc: Document | undefined = typeof document === 'undefined' ? undefined : document
): Element | null {
  if (!doc) return null
  let activeElement = doc.activeElement

  // Handle shadow DOM
  while (activeElement?.shadowRoot?.activeElement) {
    activeElement = activeElement.shadowRoot.activeElement
  }

  return activeElement
}

/**
 * Focus an element safely
 */
export function focusElement(
  element: HTMLElement | null | undefined,
  options?: FocusOptions
): boolean {
  if (!element) return false

  try {
    element.focus(options)
    return getActiveElement() === element
  } catch {
    return false
  }
}

/**
 * Snapshot of focus and scroll position taken before a modal opens
 */
export interface FocusState {
  element: HTMLElement | null
  scrollX: number
  scrollY: number
}

/**
 * Capture the currently focused element and scroll position.
 * Returns null outside the browser.
 */
export function captureFocus(): FocusState | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return null
  }
  const activeElement = getActiveElement()
  return {
    element: activeElement instanceof HTMLElement ? activeElement : null,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
  }
}

/**
 * Focus the element of a captured focus state (if it is still connected).
 */
export function restoreFocusState(
  state: FocusState | null,
  preventScroll: boolean = true
): void {
  if (!state) return

  const { element, scrollX, scrollY } = state

  if (element && element.isConnected) {
    focusElement(element, { preventScroll })

    // Restore scroll position if needed
    if (preventScroll) {
      window.scrollTo(scrollX, scrollY)
    }
  }
}

let savedFocus: FocusState | null = null

/**
 * Save the current focus state (single global slot).
 * @deprecated Use {@link captureFocus}; the global slot is shared by every caller.
 */
export function saveFocus(): void {
  savedFocus = captureFocus()
}

/**
 * Restore previously saved focus state
 * @deprecated Use {@link restoreFocusState}.
 */
export function restoreFocus(preventScroll: boolean = true): void {
  const state = savedFocus
  savedFocus = null
  restoreFocusState(state, preventScroll)
}

/**
 * Clear saved focus without restoring
 */
export function clearSavedFocus(): void {
  savedFocus = null
}

/**
 * Check if focus is within a container
 */
export function isFocusWithin(container: HTMLElement): boolean {
  const activeElement = getActiveElement()
  if (!activeElement) return false
  return containsComposed(container, activeElement)
}
