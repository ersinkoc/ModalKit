// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { renderToString } from 'react-dom/server'
import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalContent,
  useModal,
} from '../../src/adapters/react'
import { createModal } from '../../src'
import { modalStack } from '../../src/core/stack'

describe('server rendering', () => {
  it('renders an open <Modal> without touching the DOM', () => {
    expect(typeof document).toBe('undefined')
    const html = renderToString(
      <Modal defaultOpen>
        <ModalTrigger>Open</ModalTrigger>
        <ModalPortal>
          <ModalContent>hi</ModalContent>
        </ModalPortal>
      </Modal>
    )
    expect(html).toContain('Open')
  })

  it('renders useModal({ open: true }) without touching the DOM', () => {
    function Hook() {
      const modal = useModal({ open: true })
      return <span>{String(modal.isOpen)}</span>
    }
    expect(renderToString(<Hook />)).toContain('false')
  })

  it('createModal can open and close without a DOM', () => {
    const modal = createModal({ defaultOpen: true })
    expect(modal.isOpen()).toBe(true)
    modal.close()
    modal.open()
    modal.destroy()
    expect(modal.isOpen()).toBe(false)
  })
})

describe('server rendering: modal stack', () => {
  it('createModal does not enter the global modal stack without a DOM', () => {
    const before = modalStack.count()
    const initiallyOpen = createModal({ defaultOpen: true })
    const opened = createModal()
    opened.open()
    expect(initiallyOpen.isOpen() && opened.isOpen()).toBe(true)
    expect(modalStack.count()).toBe(before)
    initiallyOpen.destroy()
    opened.destroy()
  })
})

describe('server rendering: stacked modals', () => {
  it('closes stacked modals without a DOM', () => {
    const a = createModal()
    const b = createModal()
    a.open()
    b.open()
    a.close()
    b.close()
    expect(a.isOpen() || b.isOpen()).toBe(false)
  })
})
