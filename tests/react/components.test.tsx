import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createRef, useState } from 'react'
import { render, act, fireEvent, cleanup, screen } from '@testing-library/react'
import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
  ModalClose,
  ConfirmDialog,
  AlertDialog,
  PromptDialog,
  useConfirm,
  useAlert,
  usePrompt,
  useModalComponentContext,
  useModalContext,
  modals,
  ModalProvider,
} from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { resetScrollLock } from '../../src/features/scroll-lock'

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

describe('React components', () => {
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
    document.body.innerHTML = ''
  })

  it('renders the full compound structure with asChild, refs and custom ids', async () => {
    const overlayRef = createRef<HTMLDivElement>()
    const containerRef = vi.fn()
    const contentRef = createRef<HTMLDivElement>()
    render(
      <Modal>
        <ModalTrigger asChild className="extra">
          <a className="link" href="#x">
            Open
          </a>
        </ModalTrigger>
        <ModalPortal>
          <ModalOverlay ref={overlayRef} className="ov">
            <ModalContainer ref={containerRef} position="top">
              <ModalContent
                ref={contentRef}
                size="full"
                aria-label="Custom label"
                role="alertdialog"
              >
                <ModalHeader>
                  <ModalTitle id="custom-title">Title</ModalTitle>
                  <ModalClose asChild className="x" aria-label="Dismiss">
                    <span className="icon">x</span>
                  </ModalClose>
                </ModalHeader>
                <ModalBody>
                  <ModalDescription id="custom-desc">Description</ModalDescription>
                </ModalBody>
                <ModalFooter>
                  <ModalClose>Cancel</ModalClose>
                </ModalFooter>
              </ModalContent>
            </ModalContainer>
          </ModalOverlay>
        </ModalPortal>
      </Modal>
    )
    const trigger = screen.getByText('Open')
    expect(trigger.className).toBe('link extra')
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    fireEvent.click(trigger)
    await flush()

    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveAttribute('aria-label', 'Custom label')
    expect(dialog).not.toHaveAttribute('aria-labelledby')
    expect(overlayRef.current).not.toBeNull()
    expect(containerRef).toHaveBeenCalled()
    expect(contentRef.current).toBe(dialog)
    expect(screen.getByText('Title').id).toBe('custom-title')
    expect(screen.getByText('Description').id).toBe('custom-desc')
    expect(screen.getByLabelText('Dismiss').className).toBe('icon x')

    // Clicking inside the content does not close
    fireEvent.click(dialog)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Dismiss'))
    await flush()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('accepts object refs and a custom portal container', async () => {
    const host = document.createElement('section')
    document.body.appendChild(host)
    const containerRef = createRef<HTMLDivElement>()
    const overlayRef = vi.fn()
    render(
      <Modal defaultOpen>
        <ModalPortal container={host}>
          <ModalOverlay ref={overlayRef}>
            <ModalContainer ref={containerRef}>
              <ModalContent ref={vi.fn<(element: HTMLDivElement | null) => void>()}>
                <ModalTrigger className="t">trigger</ModalTrigger>
                <ModalClose className="c">close</ModalClose>
              </ModalContent>
            </ModalContainer>
          </ModalOverlay>
        </ModalPortal>
      </Modal>
    )
    await flush()
    expect(host.querySelector('[role="dialog"]')).not.toBeNull()
    expect(containerRef.current).not.toBeNull()
    expect(overlayRef).toHaveBeenCalled()
  })

  it('throws when compound components are used outside <Modal>', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    function Orphan() {
      useModalComponentContext()
      return null
    }
    expect(() => render(<Orphan />)).toThrow(/within a Modal/)
    function OrphanProvider() {
      useModalContext()
      return null
    }
    expect(() => render(<OrphanProvider />)).toThrow(/ModalProvider/)
    spy.mockRestore()
  })

  it('ConfirmDialog calls onConfirm / onCancel', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title="Delete?"
          description="Sure?"
          variant="danger"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      )
    }
    const { unmount } = render(<Host />)
    await flush()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Confirm'))
    await flush()
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    unmount()

    render(<Host />)
    await flush()
    fireEvent.click(screen.getByText('Cancel'))
    await flush()
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('AlertDialog calls onConfirm', async () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <AlertDialog
        open
        onOpenChange={onOpenChange}
        title="Saved"
        description="Done"
        variant="success"
        onConfirm={onConfirm}
      />
    )
    await flush()
    fireEvent.click(screen.getByText('OK'))
    expect(onConfirm).toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('PromptDialog validates and confirms the value', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <PromptDialog
          open={open}
          onOpenChange={setOpen}
          title="Name"
          description="Your name"
          defaultValue="ab"
          required
          minLength={2}
          maxLength={5}
          validate={(v) => (v === 'bad' ? 'No bad' : v === 'nope' ? false : true)}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      )
    }
    render(<Host />)
    await flush()
    const input = screen.getByRole<HTMLInputElement>('textbox')
    expect(input.value).toBe('ab')

    const submit = (value: string) => {
      fireEvent.change(input, { target: { value } })
      fireEvent.keyDown(input, { key: 'Enter' })
    }
    submit('  ')
    expect(screen.getByText('This field is required')).toBeInTheDocument()
    submit('a')
    expect(screen.getByText('Minimum 2 characters required')).toBeInTheDocument()
    submit('toolong')
    expect(screen.getByText('Maximum 5 characters allowed')).toBeInTheDocument()
    submit('bad')
    expect(screen.getByText('No bad')).toBeInTheDocument()
    submit('nope')
    expect(screen.getByText('Invalid input')).toBeInTheDocument()
    fireEvent.keyDown(input, { key: 'a' })
    submit('good')
    await flush()
    expect(onConfirm).toHaveBeenCalledWith('good')
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('PromptDialog cancel', async () => {
    const onCancel = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <PromptDialog open onOpenChange={onOpenChange} onConfirm={vi.fn()} onCancel={onCancel} />
    )
    await flush()
    fireEvent.click(screen.getByText('OK'))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    fireEvent.click(screen.getByText('Cancel'))
    expect(onCancel).toHaveBeenCalled()
  })

  it('dialog hooks and the imperative API open core dialogs', async () => {
    let api: {
      confirm: ReturnType<typeof useConfirm>
      alert: ReturnType<typeof useAlert>
      prompt: ReturnType<typeof usePrompt>
    } | null = null
    function Host() {
      api = { confirm: useConfirm(), alert: useAlert(), prompt: usePrompt() }
      return null
    }
    render(<Host />)

    const clickLast = async (text: string) => {
      await flush()
      const buttons = screen.getAllByText(text)
      fireEvent.click(buttons[buttons.length - 1]!)
    }

    const results: unknown[] = []
    const run = async (promise: Promise<unknown>, button: string) => {
      await clickLast(button)
      results.push(await promise)
    }

    await run(api!.confirm('a?'), 'Confirm')
    await run(api!.confirm({ message: 'b?' }), 'Cancel')
    await run(
      api!.confirm({ message: 'c?', buttons: [{ text: 'Later', value: 'later' }] }),
      'Later'
    )
    await run(api!.alert('hi'), 'OK')
    await run(api!.alert({ message: 'hi' }), 'OK')
    await run(api!.prompt('name?'), 'Cancel')
    await run(api!.prompt({ message: 'name?' }), 'Cancel')
    await run(modals.confirm('x'), 'Confirm')
    await run(modals.confirm({ message: 'x' }), 'Confirm')
    await run(modals.confirm({ message: 'x', buttons: [{ text: 'Yes', value: 'y' }] }), 'Yes')
    await run(modals.alert('x'), 'OK')
    await run(modals.alert({ message: 'x' }), 'OK')
    await run(modals.prompt('x'), 'Cancel')
    await run(modals.prompt({ message: 'x' }), 'Cancel')

    expect(results).toEqual([
      true,
      false,
      'later',
      undefined,
      undefined,
      null,
      null,
      true,
      true,
      'y',
      undefined,
      undefined,
      null,
      null,
    ])
  })

  it('PromptDialog focuses and selects the default value on every open', async () => {
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button onClick={() => setOpen(true)}>reopen</button>
          <PromptDialog
            open={open}
            onOpenChange={setOpen}
            defaultValue="hello"
            onConfirm={vi.fn()}
          />
        </>
      )
    }
    render(<Host />)
    await flush()
    let input = screen.getByRole<HTMLInputElement>('textbox')
    expect(document.activeElement).toBe(input)
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 5])

    fireEvent.change(input, { target: { value: 'changed' } })
    fireEvent.click(screen.getByText('Cancel'))
    await flush()
    fireEvent.click(screen.getByText('reopen'))
    await flush()
    input = screen.getByRole<HTMLInputElement>('textbox')
    expect(input.value).toBe('hello')
    expect(document.activeElement).toBe(input)
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 5])
  })

  it('closes when the container (outside the content) is clicked', async () => {
    const onOpenChange = vi.fn()
    render(
      <Modal defaultOpen onOpenChange={onOpenChange}>
        <ModalPortal>
          <ModalContainer>
            <ModalContent>body</ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    )
    await flush()
    fireEvent.click(document.querySelector('[data-modalkit-container]')!)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('ModalProvider closeModal / closeAll', async () => {
    let ctx: ReturnType<typeof useModalContext> | null = null
    function Opener() {
      ctx = useModalContext()
      return null
    }
    const onClose = vi.fn()
    render(
      <ModalProvider>
        <Opener />
      </ModalProvider>
    )
    let first = ''
    act(() => {
      first = ctx!.openModal({ content: 'first', onClose })
      ctx!.openModal({ id: 'second', content: 'second', title: 'Second title', size: 'lg' })
      ctx!.openModal({ content: 'third' })
    })
    await flush()
    expect(screen.getByText('first')).toBeInTheDocument()
    expect(modalStack.count()).toBe(3)
    const titled = screen.getByText('Second title')
    const dialog = titled.closest('[role="dialog"]') as HTMLElement
    expect(dialog.getAttribute('aria-labelledby')).toBe(titled.id)
    expect(dialog.style.maxWidth).toBe('600px')

    act(() => ctx!.closeModal(first))
    act(() => ctx!.closeModal('missing'))
    await flush()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('first')).toBeNull()

    act(() => ctx!.closeAll())
    await flush()
    expect(modalStack.count()).toBe(0)
    expect(screen.queryByText('second')).toBeNull()
  })
})
