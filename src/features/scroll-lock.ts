/**
 * Scroll lock implementation for ModalKit
 */

import type { ScrollLock } from '../types'
import { getScrollbarWidth, isBrowser } from '../utils/dom'

/**
 * Inline body styles that the lock changes (and restores on unlock)
 */
const LOCKED_PROPERTIES = ['overflow', 'paddingRight', 'position', 'top', 'left', 'width'] as const

type LockedProperty = (typeof LOCKED_PROPERTIES)[number]

// Reference counting for multiple modals
let lockCount = 0

// Original inline body styles, captured on the first lock
let originalStyles: Record<LockedProperty, string> | null = null

// Scroll position saved for the iOS `position: fixed` technique
let scrollPosition: { x: number; y: number } | null = null

/**
 * Check if iOS / iPadOS Safari (iPadOS 13+ reports itself as "MacIntel")
 * @internal
 */
function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

/**
 * Get current scroll position
 * @internal
 */
function getScrollPosition(): { x: number; y: number } {
  return {
    x: window.scrollX || document.documentElement.scrollLeft || 0,
    y: window.scrollY || document.documentElement.scrollTop || 0,
  }
}

function restoreBody(): void {
  const { style } = document.body
  if (originalStyles) {
    for (const property of LOCKED_PROPERTIES) {
      style[property] = originalStyles[property]
    }
    originalStyles = null
  }
  if (scrollPosition) {
    const { x, y } = scrollPosition
    scrollPosition = null
    window.scrollTo(x, y)
  }
}

/**
 * Lock body scroll
 */
function lock(): void {
  // No DOM (SSR): nothing to lock
  if (!isBrowser()) return

  lockCount++

  // Only apply lock on first call
  if (lockCount > 1) return

  const { style } = document.body
  const hasScrollbar = window.innerWidth > document.documentElement.clientWidth
  // With `scrollbar-gutter: stable` the gutter stays when the scrollbar goes:
  // padding would shift the content instead of preventing a shift
  const stableGutter = /stable/.test(
    getComputedStyle(document.documentElement).scrollbarGutter ?? ''
  )
  const scrollbarWidth = hasScrollbar && !stableGutter ? getScrollbarWidth() : 0

  // Save original styles
  originalStyles = {} as Record<LockedProperty, string>
  for (const property of LOCKED_PROPERTIES) {
    originalStyles[property] = style[property]
  }

  // Apply lock styles
  style.overflow = 'hidden'

  // Add padding to prevent layout shift from scrollbar disappearing
  if (scrollbarWidth > 0) {
    const currentPadding = parseInt(getComputedStyle(document.body).paddingRight, 10) || 0
    style.paddingRight = `${currentPadding + scrollbarWidth}px`
  }

  // iOS Safari ignores overflow:hidden on body; pin the body instead
  if (isIOS()) {
    scrollPosition = getScrollPosition()
    style.position = 'fixed'
    style.top = `-${scrollPosition.y}px`
    style.left = `-${scrollPosition.x}px`
    style.width = '100%'
  }
}

/**
 * Unlock body scroll
 */
function unlock(): void {
  if (lockCount === 0) return

  lockCount--

  // Only remove lock on last call
  if (lockCount > 0) return

  restoreBody()
}

/**
 * Check if scroll is locked
 */
function isLocked(): boolean {
  return lockCount > 0
}

/**
 * Force reset scroll lock (useful for testing)
 * @internal
 */
export function resetScrollLock(): void {
  if (isBrowser()) {
    restoreBody()
  }
  originalStyles = null
  scrollPosition = null
  lockCount = 0
}

/**
 * Scroll lock singleton
 */
export const scrollLock: ScrollLock = {
  lock,
  unlock,
  isLocked,
}
