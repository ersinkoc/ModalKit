/**
 * Regressions fixed in 1.1.2 (React adapter)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createRef } from 'react'
import { render, act, fireEvent, cleanup } from '@testing-library/react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalClose,
  ModalTrigger,
  useModal,
} from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { resetScrollLock } from '../../src/features/scroll-lock'

async function flush(ms = 10): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms))
  })
}

const byId = (id: string) => document.getElementById(id)!

beforeEach(() => {
  vi.useRealTimers()
  modalStack.closeAll()
  resetScrollLock()
})
afterEach(() => {
  cleanup()
  modalStack.closeAll()
  resetScrollLock()
})

describe('1.1.2: asChild composes the child props', () => {
  it("ModalTrigger asChild runs the child's onClick, then opens", async () => {
    const calls: string[] = []
    render(
      <Modal onOpenChange={(open) => calls.push(`open:${open}`)}>
        <ModalTrigger asChild>
          <button id="t" onClick={() => calls.push('child')}>
            Open
          </button>
        </ModalTrigger>
      </Modal>
    )
    fireEvent.click(byId('t'))
    await flush()
    expect(calls).toEqual(['child', 'open:true'])
  })

  it("ModalClose asChild runs the child's onClick, then closes", async () => {
    const calls: string[] = []
    render(
      <Modal defaultOpen onOpenChange={(open) => calls.push(`open:${open}`)}>
        <ModalPortal>
          <ModalContent>
            <ModalClose asChild>
              <button id="c" onClick={() => calls.push('child')}>
                Cancel
              </button>
            </ModalClose>
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    fireEvent.click(byId('c'))
    await flush()
    expect(calls).toEqual(['child', 'open:false'])
  })

  it('event.preventDefault() in the child onClick skips ModalKit', async () => {
    const onOpenChange = vi.fn()
    render(
      <Modal defaultOpen onOpenChange={onOpenChange}>
        <ModalTrigger asChild>
          <button id="t" onClick={(e) => e.preventDefault()}>
            Open
          </button>
        </ModalTrigger>
        <ModalPortal>
          <ModalContent>
            <ModalClose asChild>
              <button id="c" onClick={(e) => e.preventDefault()}>
                Cancel
              </button>
            </ModalClose>
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    fireEvent.click(byId('c'))
    await flush()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(byId('c')).toBeTruthy()
  })

  it('keeps the child ref, joins className and merges style', async () => {
    const triggerRef = createRef<HTMLButtonElement>()
    const closeRef = createRef<HTMLButtonElement>()
    render(
      <Modal defaultOpen>
        <ModalTrigger asChild className="extra">
          <button id="t" ref={triggerRef} className="own">
            Open
          </button>
        </ModalTrigger>
        <ModalPortal>
          <ModalContent>
            <ModalClose asChild className="extra" style={{ marginLeft: '8px', color: 'blue' }}>
              <button id="c" ref={closeRef} className="own" style={{ color: 'red' }}>
                Cancel
              </button>
            </ModalClose>
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    expect(triggerRef.current).toBe(byId('t'))
    expect(closeRef.current).toBe(byId('c'))
    expect(byId('t').className).toBe('own extra')
    expect(byId('c').className).toBe('own extra')
    expect(byId('c').style.marginLeft).toBe('8px')
    expect(byId('c').style.color).toBe('red')
  })
})

describe('1.1.2: onOverlayClick fires once per click', () => {
  it('<ModalContainer> inside <ModalOverlay>', async () => {
    const onOverlayClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Modal defaultOpen onOverlayClick={onOverlayClick} onOpenChange={onOpenChange}>
        <ModalPortal>
          <ModalOverlay>
            <ModalContainer>
              <ModalContent>Body</ModalContent>
            </ModalContainer>
          </ModalOverlay>
        </ModalPortal>
      </Modal>
    )
    await flush()
    fireEvent.click(document.querySelector('[data-modalkit-container]')!)
    await flush()
    expect(onOverlayClick).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('preventDefault() in onOverlayClick still keeps it open', async () => {
    const onOverlayClick = vi.fn((e: MouseEvent) => e.preventDefault())
    render(
      <Modal defaultOpen onOverlayClick={onOverlayClick}>
        <ModalPortal>
          <ModalOverlay>
            <ModalContainer>
              <ModalContent>Body</ModalContent>
            </ModalContainer>
          </ModalOverlay>
        </ModalPortal>
      </Modal>
    )
    await flush()
    fireEvent.click(document.querySelector('[data-modalkit-container]')!)
    await flush()
    expect(onOverlayClick).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[data-modalkit-content]')).toBeTruthy()
  })

  it('useModal getters nested (container inside overlay), two separate clicks', async () => {
    const onOverlayClick = vi.fn((e: MouseEvent) => e.preventDefault())
    function Custom() {
      const modal = useModal({ defaultOpen: true, onOverlayClick })
      return (
        <div {...modal.getOverlayProps()}>
          <div {...modal.getContainerProps()}>
            <div {...modal.getContentProps()}>Body</div>
          </div>
        </div>
      )
    }
    render(<Custom />)
    await flush()
    fireEvent.click(document.querySelector('[data-modalkit-container]')!)
    fireEvent.click(document.querySelector('[data-modalkit-overlay]')!)
    await flush()
    expect(onOverlayClick).toHaveBeenCalledTimes(2)
  })
})
