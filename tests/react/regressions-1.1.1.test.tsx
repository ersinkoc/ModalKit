/**
 * Regressions fixed in 1.1.1 (React adapter)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useState } from 'react'
import { render, act, fireEvent, cleanup } from '@testing-library/react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalDescription,
  ModalClose,
  ModalTrigger,
  ModalProvider,
  useModal,
  useModalContext,
  type ModalContextValue,
} from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { resetScrollLock } from '../../src/features/scroll-lock'

async function flush(ms = 10): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms))
  })
}

const dialog = () => document.querySelector<HTMLElement>('[data-modalkit-content]')!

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

describe('1.1.1: ModalContent aria-labelledby / aria-describedby', () => {
  it('references custom <ModalTitle id> and <ModalDescription id>', async () => {
    render(
      <Modal defaultOpen>
        <ModalPortal>
          <ModalContent>
            <ModalTitle id="my-title">Title</ModalTitle>
            <ModalDescription id="my-desc">Text</ModalDescription>
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    expect(dialog().getAttribute('aria-labelledby')).toBe('my-title')
    expect(dialog().getAttribute('aria-describedby')).toBe('my-desc')
  })

  it('omits them when no ModalTitle / ModalDescription is rendered', async () => {
    function Toggle() {
      const [withDesc, setWithDesc] = useState(true)
      return (
        <Modal defaultOpen>
          <ModalPortal>
            <ModalContent>
              <ModalTitle>Title</ModalTitle>
              {withDesc && <ModalDescription>Text</ModalDescription>}
              <button onClick={() => setWithDesc(false)}>hide</button>
            </ModalContent>
          </ModalPortal>
        </Modal>
      )
    }
    render(<Toggle />)
    await flush()
    const describedBy = dialog().getAttribute('aria-describedby')!
    expect(document.getElementById(describedBy)?.textContent).toBe('Text')
    expect(document.getElementById(dialog().getAttribute('aria-labelledby')!)?.textContent).toBe(
      'Title'
    )

    fireEvent.click(document.querySelector('button')!)
    await flush()
    expect(dialog().hasAttribute('aria-describedby')).toBe(false)
  })

  it('explicit ariaLabelledBy / ariaDescribedBy / aria-label still win', async () => {
    render(
      <Modal defaultOpen ariaLabelledBy="outer-label" ariaDescribedBy="outer-desc">
        <ModalPortal>
          <ModalContent>
            <ModalTitle>Title</ModalTitle>
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    expect(dialog().getAttribute('aria-labelledby')).toBe('outer-label')
    expect(dialog().getAttribute('aria-describedby')).toBe('outer-desc')
    cleanup()

    render(
      <Modal defaultOpen>
        <ModalPortal>
          <ModalContent aria-label="Named">
            <ModalTitle>Title</ModalTitle>
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    expect(dialog().getAttribute('aria-label')).toBe('Named')
    expect(dialog().hasAttribute('aria-labelledby')).toBe(false)
  })

  it('managed modals reference the title only when there is one', async () => {
    let api: ModalContextValue | null = null
    function Grab() {
      api = useModalContext()
      return null
    }
    render(
      <ModalProvider>
        <Grab />
      </ModalProvider>
    )
    act(() => {
      api!.openModal({ content: <p>Body</p> })
    })
    await flush()
    expect(dialog().hasAttribute('aria-labelledby')).toBe(false)
    expect(dialog().hasAttribute('aria-describedby')).toBe(false)
    act(() => api!.closeAll())
    await flush()

    act(() => {
      api!.openModal({ title: 'Managed', content: 'Body' })
    })
    await flush()
    expect(document.getElementById(dialog().getAttribute('aria-labelledby')!)?.textContent).toBe(
      'Managed'
    )
    expect(dialog().hasAttribute('aria-describedby')).toBe(false)
    act(() => api!.closeAll())
    await flush()

    act(() => {
      api!.openModal({ ariaLabel: 'Named', content: 'Body' })
    })
    await flush()
    expect(dialog().getAttribute('aria-label')).toBe('Named')
    expect(dialog().hasAttribute('aria-labelledby')).toBe(false)
    act(() => api!.closeAll())
    await flush()
  })

  it('managed modals close on Escape and on overlay clicks with DOM events', async () => {
    let api: ModalContextValue | null = null
    const onEscapeKeyDown = vi.fn()
    const onOverlayClick = vi.fn()
    function Grab() {
      api = useModalContext()
      return null
    }
    render(
      <ModalProvider>
        <Grab />
      </ModalProvider>
    )
    act(() => {
      api!.openModal({
        content: ({ close }) => <button onClick={close}>x</button>,
        onEscapeKeyDown,
      })
    })
    await flush()
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await flush()
    expect(onEscapeKeyDown.mock.calls[0]![0]).toBeInstanceOf(KeyboardEvent)
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()

    act(() => {
      api!.openModal({ content: 'Body', onOverlayClick })
    })
    await flush()
    fireEvent.click(document.querySelector('[data-modalkit-container]')!)
    await flush()
    expect(onOverlayClick.mock.calls[0]![0]).toBeInstanceOf(MouseEvent)
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()

    act(() => {
      api!.openModal({ content: ({ close }) => <button onClick={close}>x</button> })
    })
    await flush()
    fireEvent.click(document.querySelector('[data-modalkit-content] button')!)
    await flush()
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()
  })
})

describe('1.1.1: useModal props getters spread onto React elements', () => {
  it('handlers accept React events (and DOM events) and pass DOM events to callbacks', async () => {
    const onOverlayClick = vi.fn()
    const onEscapeKeyDown = vi.fn()
    let latest: ReturnType<typeof useModal> | null = null
    function Custom() {
      const modal = useModal({ onOverlayClick, onEscapeKeyDown })
      latest = modal
      return (
        <>
          {/* Spreading must type-check under strict TS (tsconfig.test.json) */}
          <button {...modal.getTriggerProps()}>Open</button>
          {modal.isOpen && (
            <div {...modal.getOverlayProps()} data-testid="overlay">
              <div {...modal.getContainerProps()} data-testid="container">
                <div {...modal.getContentProps()}>
                  <h2 {...modal.getTitleProps()}>Title</h2>
                  <button {...modal.getCloseButtonProps()}>Close</button>
                </div>
              </div>
            </div>
          )}
        </>
      )
    }
    const { getByText, getByTestId, queryByTestId } = render(<Custom />)
    fireEvent.click(getByText('Open'))
    await flush()
    expect(latest!.isOpen).toBe(true)

    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await flush()
    expect(onEscapeKeyDown).toHaveBeenCalledTimes(1)
    expect(onEscapeKeyDown.mock.calls[0]![0]).toBeInstanceOf(KeyboardEvent)
    expect(latest!.isOpen).toBe(false)

    fireEvent.click(getByText('Open'))
    await flush()
    fireEvent.click(getByTestId('container'))
    await flush()
    expect(onOverlayClick.mock.calls[0]![0]).toBeInstanceOf(MouseEvent)
    expect(queryByTestId('overlay')).toBeNull()

    fireEvent.click(getByText('Open'))
    await flush()
    fireEvent.click(getByText('Close'))
    await flush()
    expect(latest!.isOpen).toBe(false)

    // DOM events still work (vanilla-style callers)
    act(() => latest!.getTriggerProps().onClick(new MouseEvent('click')))
    await flush()
    expect(latest!.isOpen).toBe(true)
    act(() => latest!.getContentProps().onKeyDown(new KeyboardEvent('keydown', { key: 'Escape' })))
    await flush()
    expect(latest!.isOpen).toBe(false)
  })

  it('Escape handled by the modal stops React propagation and prevents the default', async () => {
    const outerKeyDown = vi.fn()
    let defaultPrevented: boolean | null = null
    render(
      <div
        onKeyDown={(e) => {
          outerKeyDown()
          defaultPrevented = e.isDefaultPrevented()
        }}
      >
        <Modal defaultOpen>
          <ModalPortal>
            <ModalContent>
              <ModalTitle>Title</ModalTitle>
            </ModalContent>
          </ModalPortal>
        </Modal>
      </div>
    )
    await flush()
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await flush()
    expect(outerKeyDown).not.toHaveBeenCalled()
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()

    // Other keys bubble as usual
    render(
      <div
        onKeyDown={(e) => {
          outerKeyDown()
          defaultPrevented = e.isDefaultPrevented()
        }}
      >
        <Modal defaultOpen>
          <ModalPortal>
            <ModalContent>
              <ModalTitle>Title</ModalTitle>
            </ModalContent>
          </ModalPortal>
        </Modal>
      </div>
    )
    await flush()
    fireEvent.keyDown(dialog(), { key: 'a' })
    expect(outerKeyDown).toHaveBeenCalledTimes(1)
    expect(defaultPrevented).toBe(false)
  })
})

describe('1.1.1: <Modal animated> can change after mount', () => {
  it('animates when animated is turned on after the modal was created', async () => {
    function App({ animated, open }: { animated: boolean; open: boolean }) {
      return (
        <Modal open={open} onOpenChange={() => {}} animated={animated} animationDuration={20}>
          <ModalPortal>
            <ModalOverlay />
            <ModalContainer>
              <ModalContent>
                <ModalTitle>A</ModalTitle>
              </ModalContent>
            </ModalContainer>
          </ModalPortal>
        </Modal>
      )
    }
    const { rerender } = render(<App animated={false} open={false} />)
    rerender(<App animated open={false} />)
    rerender(<App animated open />)
    expect(dialog().getAttribute('data-state')).toBe('entering')
    await flush(40)
    expect(dialog().getAttribute('data-state')).toBe('entered')
    rerender(<App animated open={false} />)
    expect(dialog().getAttribute('data-state')).toBe('exiting')
    await flush(60)
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()

    // and back off: closes without an exit animation
    rerender(<App animated={false} open />)
    expect(dialog().getAttribute('data-state')).toBe('entered')
    rerender(<App animated={false} open={false} />)
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()
  })
})

describe('1.1.1: ModalClose aria-label', () => {
  it('only labels icon-only buttons with "Close"', async () => {
    render(
      <Modal defaultOpen>
        <ModalTrigger asChild>
          <button>Open</button>
        </ModalTrigger>
        <ModalPortal>
          <ModalContent>
            <ModalTitle>T</ModalTitle>
            <ModalClose>Cancel</ModalClose>
            <ModalClose asChild>
              <button>
                <span>Done</span>
              </button>
            </ModalClose>
            <ModalClose asChild>
              <button aria-label="Dismiss dialog">
                <svg />
              </button>
            </ModalClose>
            <ModalClose asChild>
              <button>
                <svg />
              </button>
            </ModalClose>
            <ModalClose aria-label="Explicit">Cancel</ModalClose>
            <ModalClose>{0}</ModalClose>
            <ModalClose> </ModalClose>
            <ModalClose />
          </ModalContent>
        </ModalPortal>
      </Modal>
    )
    await flush()
    const labels = Array.from(document.querySelectorAll('[data-modalkit-close]')).map((el) =>
      el.getAttribute('aria-label')
    )
    expect(labels).toEqual([
      null,
      null,
      'Dismiss dialog',
      'Close',
      'Explicit',
      null,
      'Close',
      'Close',
    ])
  })
})
