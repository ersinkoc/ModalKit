/**
 * Errors thrown by user callbacks: an open/close/destroy call finishes its
 * bookkeeping (onOpenChange included) and then throws the first error to its
 * caller; from a key, a click or a timer the error is reported on the console
 * with the "[ModalKit]" prefix.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { createModal } from '../../../src/core/modal'
import { modalStack } from '../../../src/core/stack'
import { resetScrollLock } from '../../../src/features/scroll-lock'
import type { ModalConfig } from '../../../src/types'

const failure = new Error('callback failed')
const thrower = (): void => {
  throw failure
}

function openModal(config: ModalConfig) {
  const openChange: boolean[] = []
  const modal = createModal({
    animated: false,
    ...config,
    onOpenChange: (open) => {
      openChange.push(open)
    },
  })
  const overlay = document.createElement('div')
  document.body.appendChild(overlay)
  modal.getOverlayProps().ref(overlay)
  modal.open()
  return { modal, overlay, openChange }
}

function backdropClick(target: HTMLElement): MouseEvent {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'target', { value: target })
  return event
}

describe('errors from user callbacks', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    try {
      modalStack.closeAll()
    } catch {
      // a test's throwing onClose
    }
    resetScrollLock()
    document.body.innerHTML = ''
  })

  it.each([
    ['Escape', { onClose: thrower }],
    ['Escape', { onEscapeKeyDown: thrower }],
    ['the backdrop', { onClose: thrower }],
    ['the backdrop', { onOverlayClick: thrower }],
    ['the close button', { onClose: thrower }],
  ] as const)('closing with %s still closes and reports a throwing callback', (way, config) => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { modal, overlay, openChange } = openModal(config)

    expect(() => {
      if (way === 'Escape') {
        modal
          .getContentProps()
          .onKeyDown(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
      } else if (way === 'the backdrop') {
        modal.getOverlayProps().onClick(backdropClick(overlay))
      } else {
        modal.getCloseButtonProps().onClick(new MouseEvent('click'))
      }
    }).not.toThrow()

    expect(modal.isOpen()).toBe(false)
    expect(openChange).toEqual([true, false])
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/^\[ModalKit\] /), failure)
  })

  it('close() and open() call onOpenChange, then throw the error to the caller', () => {
    const { modal, openChange } = openModal({ onClose: thrower })
    expect(() => modal.close()).toThrow(failure)
    expect(openChange).toEqual([true, false])

    const opened: boolean[] = []
    const other = createModal({
      animated: false,
      onOpen: thrower,
      onOpenChange: (open) => {
        opened.push(open)
      },
    })
    expect(() => other.open()).toThrow(failure)
    expect(other.isOpen()).toBe(true)
    expect(opened).toEqual([true])
    expect(modalStack.getTopMost()).toBe(other)
  })

  it('destroy() finishes its cleanup when onClose throws', () => {
    const modal = createModal({ animated: true, animationDuration: 1000, onClose: thrower })
    modal.open()

    expect(() => modal.destroy()).toThrow(failure)
    expect(modal.getState()).toMatchObject({ open: false, mounted: false, animationState: 'idle' })
    expect(modalStack.count()).toBe(0)
  })

  it('modalStack.closeAll() closes every modal, then throws the first error', () => {
    const bottom = createModal({ animated: false })
    const top = createModal({ animated: false, onClose: thrower })
    bottom.open()
    top.open()

    expect(() => modalStack.closeAll()).toThrow(failure)
    expect(bottom.isOpen()).toBe(false)
    expect(top.isOpen()).toBe(false)
    expect(modalStack.count()).toBe(0)
  })

  it('a modal that closes the others still opens when their onClose throws', () => {
    const other = createModal({ animated: false, onClose: thrower })
    other.open()
    const solo = createModal({ animated: false, stackable: false })

    expect(() => solo.open()).toThrow(failure)
    expect(other.isOpen()).toBe(false)
    expect(solo.isOpen()).toBe(true)
    expect(modalStack.getAll()).toEqual([solo])
  })

  it('a throwing animation callback does not leave the modal mounted or animating', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const modal = createModal({
      animated: true,
      animationDuration: 100,
      onAnimationStart: thrower,
      onAnimationEnd: thrower,
    })

    expect(() => modal.open()).toThrow(failure)
    expect(() => vi.advanceTimersByTime(200)).not.toThrow()
    expect(modal.getAnimationState()).toBe('entered')
    expect(() => modal.close()).toThrow(failure)
    expect(() => vi.advanceTimersByTime(200)).not.toThrow()
    expect(modal.getState()).toMatchObject({ mounted: false, animationState: 'idle' })
    expect(modal.isAnimating()).toBe(false)
    expect(errorSpy).toHaveBeenCalledWith('[ModalKit] Error in onAnimationEnd:', failure)
  })

  it('stack listener and subscriber errors carry the package prefix', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const off = modalStack.on('change', thrower)
    const modal = createModal({ animated: false })
    const unsubscribe = modal.subscribe(thrower)
    const next = vi.fn()
    modal.subscribe(next)
    modal.open()

    expect(next).toHaveBeenCalled()
    expect(errorSpy).toHaveBeenCalledWith(
      '[ModalKit] Error in event handler for "change":',
      failure
    )
    expect(errorSpy).toHaveBeenCalledWith('[ModalKit] Error in subscriber:', failure)
    off()
    unsubscribe()
  })
})
