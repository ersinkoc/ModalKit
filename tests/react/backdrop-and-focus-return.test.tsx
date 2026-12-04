/**
 * Backdrop presses that start in the content, and focus return when a parent
 * modal closes while a nested one is still open (React adapter)
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, act, fireEvent, cleanup } from '@testing-library/react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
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

describe('backdrop press that starts in the content', () => {
  it('does not close the modal when a text selection is released over the backdrop', async () => {
    const onOpenChange = vi.fn()
    render(
      <Modal defaultOpen closeOnOverlayClick animated={false} onOpenChange={onOpenChange}>
        <ModalPortal>
          <ModalOverlay>
            <ModalContainer>
              <ModalContent>
                <p id="text">Select me</p>
              </ModalContent>
            </ModalContainer>
          </ModalOverlay>
        </ModalPortal>
      </Modal>
    )
    await flush()
    const container = document.querySelector('[data-modalkit-container]')!

    // The browser fires the click on the common ancestor of mousedown and mouseup
    fireEvent.mouseDown(byId('text'))
    fireEvent.mouseUp(container)
    fireEvent.click(container)
    await flush()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(byId('text')).toBeTruthy()

    // A press that starts and ends on the backdrop still closes
    fireEvent.mouseDown(container)
    fireEvent.mouseUp(container)
    fireEvent.click(container)
    await flush()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

describe('focus return when the parent modal closes first', () => {
  it('returns focus to the page trigger when a parent with an open nested modal is closed', async () => {
    function App() {
      const [editorOpen, setEditorOpen] = useState(false)
      const [confirmOpen, setConfirmOpen] = useState(false)
      return (
        <>
          <button id="trigger" onClick={() => setEditorOpen(true)}>
            Edit
          </button>
          <button id="close-all" onClick={() => setEditorOpen(false)}>
            Close all
          </button>
          <Modal open={editorOpen} animated={false} trapFocus={false}>
            <ModalPortal>
              <ModalContent>
                <button id="inner" onClick={() => setConfirmOpen(true)}>
                  Delete
                </button>
                <Modal animated={false} trapFocus={false} open={confirmOpen}>
                  <ModalPortal>
                    <ModalContent>
                      <button id="confirm">Confirm</button>
                    </ModalContent>
                  </ModalPortal>
                </Modal>
              </ModalContent>
            </ModalPortal>
          </Modal>
        </>
      )
    }
    render(<App />)
    byId('trigger').focus()
    fireEvent.click(byId('trigger'))
    await flush()
    // the nested modal is opened from the parent's content
    byId('inner').focus()
    fireEvent.click(byId('inner'))
    await flush()
    byId('confirm').focus()
    expect(modalStack.count()).toBe(2)

    // The editor is closed while its nested modal is still open (e.g. session timeout)
    fireEvent.click(byId('close-all'))
    await flush()
    expect(modalStack.count()).toBe(0)
    expect(document.activeElement).toBe(byId('trigger'))
  })
})

describe('options forwarded as undefined', () => {
  it('keeps the defaults when a wrapper forwards unset props', async () => {
    function Wrapped(props: {
      closeOnOverlayClick?: boolean
      preventScroll?: boolean
      onOpenChange: (open: boolean) => void
    }) {
      return (
        <Modal
          defaultOpen
          animated={false}
          closeOnOverlayClick={props.closeOnOverlayClick}
          preventScroll={props.preventScroll}
          onOpenChange={props.onOpenChange}
        >
          <ModalPortal>
            <ModalOverlay>
              <ModalContainer>
                <ModalContent>
                  <p id="text">Content</p>
                </ModalContent>
              </ModalContainer>
            </ModalOverlay>
          </ModalPortal>
        </Modal>
      )
    }
    const onOpenChange = vi.fn()
    render(<Wrapped onOpenChange={onOpenChange} />)
    await flush()
    expect(document.body.style.overflow).toBe('hidden')

    const container = document.querySelector('[data-modalkit-container]')!
    fireEvent.mouseDown(container)
    fireEvent.mouseUp(container)
    fireEvent.click(container)
    await flush()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
