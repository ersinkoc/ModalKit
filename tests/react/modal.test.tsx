import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { StrictMode, useState } from 'react'
import { render, act, fireEvent, cleanup, screen } from '@testing-library/react'
import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalClose,
  ModalProvider,
  useModal,
  useModalContext,
} from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { scrollLock, resetScrollLock } from '../../src/features/scroll-lock'
import type { ModalProps } from '../../src/adapters/react'

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

function Dialog(props: Omit<ModalProps, 'children'>) {
  return (
    <Modal {...props}>
      <ModalTrigger>Open</ModalTrigger>
      <ModalPortal>
        <ModalOverlay>
          <ModalContainer>
            <ModalContent>
              <ModalTitle>Title</ModalTitle>
              <button>Inside</button>
              <ModalClose />
            </ModalContent>
          </ModalContainer>
        </ModalOverlay>
      </ModalPortal>
    </Modal>
  )
}

describe('React adapter', () => {
  beforeEach(() => {
    vi.useRealTimers()
    modalStack.closeAll()
    resetScrollLock()
  })

  afterEach(async () => {
    cleanup()
    await flush()
    modalStack.closeAll()
    resetScrollLock()
  })

  it('keeps a defaultOpen modal open under StrictMode without spurious callbacks', async () => {
    const onOpenChange = vi.fn()
    const { unmount } = render(
      <StrictMode>
        <Dialog defaultOpen onOpenChange={onOpenChange} />
      </StrictMode>
    )
    await flush()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(modalStack.count()).toBe(1)
    expect(scrollLock.isLocked()).toBe(true)

    unmount()
    await flush()
    expect(modalStack.count()).toBe(0)
    expect(scrollLock.isLocked()).toBe(false)
  })

  it('locks scroll and joins the stack for <Modal open> on first render', async () => {
    const { unmount } = render(<Dialog open />)
    await flush()
    expect(scrollLock.isLocked()).toBe(true)
    expect(modalStack.count()).toBe(1)
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('dialog')).toHaveAttribute(
      'aria-labelledby',
      screen.getByText('Title').id
    )
    unmount()
    await flush()
    expect(scrollLock.isLocked()).toBe(false)
  })

  it('calls the latest onOpenChange after a re-render', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(<Dialog defaultOpen onOpenChange={first} />)
    await flush()
    rerender(<Dialog defaultOpen onOpenChange={second} />)
    await flush()

    fireEvent.click(screen.getByLabelText('Close'))
    expect(second).toHaveBeenCalledWith(false)
    expect(first).not.toHaveBeenCalled()
  })

  it('closes on overlay click and restores focus to the trigger', async () => {
    render(<Dialog />)
    const trigger = screen.getByText('Open')
    trigger.focus()
    fireEvent.click(trigger)
    await flush()

    expect(document.activeElement).toBe(screen.getByText('Inside'))
    const overlay = document.querySelector('[data-modalkit-overlay]') as HTMLElement
    fireEvent.click(overlay)
    await flush()

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('closes on Escape', async () => {
    render(<Dialog defaultOpen />)
    await flush()
    fireEvent.keyDown(screen.getByText('Inside'), { key: 'Escape' })
    await flush()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('supports controlled mode', async () => {
    function Controlled() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>external</button>
          <Dialog open={open} onOpenChange={setOpen} />
        </>
      )
    }
    render(<Controlled />)
    fireEvent.click(screen.getByText('external'))
    await flush()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Close'))
    await flush()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders in place with disablePortal', async () => {
    const { container } = render(<Dialog defaultOpen disablePortal />)
    await flush()
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it('portals into document.body by default', async () => {
    const { container } = render(<Dialog defaultOpen />)
    await flush()
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(document.querySelector('#modalkit-portal-root [role="dialog"]')).not.toBeNull()
  })

  it('useModal keeps defaultOpen under StrictMode and cleans up on unmount', async () => {
    let api: ReturnType<typeof useModal> | null = null
    function Hook() {
      api = useModal({ defaultOpen: true })
      return <div {...api.getTitleProps()}>{String(api.isOpen)}</div>
    }
    const { unmount } = render(
      <StrictMode>
        <Hook />
      </StrictMode>
    )
    await flush()
    expect(api!.isOpen).toBe(true)
    expect(api!.stackOrder).toBe(1)
    expect(modalStack.count()).toBe(1)

    act(() => api!.close())
    expect(api!.isOpen).toBe(false)
    act(() => api!.toggle())
    expect(api!.isOpen).toBe(true)

    unmount()
    await flush()
    expect(modalStack.count()).toBe(0)
    expect(scrollLock.isLocked()).toBe(false)
  })

  it('useModal follows the controlled open prop', async () => {
    let api: ReturnType<typeof useModal> | null = null
    function Hook({ open }: { open: boolean }) {
      api = useModal({ open })
      return null
    }
    const { rerender } = render(<Hook open={false} />)
    await flush()
    expect(api!.isOpen).toBe(false)
    rerender(<Hook open />)
    await flush()
    expect(api!.isOpen).toBe(true)
    rerender(<Hook open={false} />)
    await flush()
    expect(api!.isOpen).toBe(false)
  })

  it('ModalProvider releases managed modals when it unmounts', async () => {
    let ctx: ReturnType<typeof useModalContext> | null = null
    function Opener() {
      ctx = useModalContext()
      return null
    }
    const { unmount } = render(
      <ModalProvider>
        <Opener />
      </ModalProvider>
    )
    act(() => {
      ctx!.openModal({ content: ({ close }) => <button onClick={close}>done</button> })
    })
    await flush()
    expect(screen.getByText('done')).toBeInTheDocument()
    expect(scrollLock.isLocked()).toBe(true)

    unmount()
    await flush()
    expect(modalStack.count()).toBe(0)
    expect(scrollLock.isLocked()).toBe(false)
  })
})
