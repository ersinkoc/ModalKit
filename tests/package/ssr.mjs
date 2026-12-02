// Runs against the installed package (scripts/check-package.mjs), without a DOM.
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { createModal, modalStack, scrollLock } from '@oxog/modalkit'
import { Modal, ModalTrigger, ModalPortal, ModalContent, useModal } from '@oxog/modalkit/react'

assert.equal(typeof document, 'undefined')

// The core can be imported and driven without a DOM
const modal = createModal({ defaultOpen: true })
assert.equal(modal.isOpen(), true)
// Without a DOM the modal is not added to the global stack
assert.equal(modalStack.count(), 0)
assert.equal(scrollLock.isLocked(), false)
modal.close()
assert.equal(modal.isOpen(), false)
assert.equal(modalStack.count(), 0)

// Open modals server-render (closed) instead of throwing on `document`
const html = renderToString(
  h(
    Modal,
    { defaultOpen: true },
    h(ModalTrigger, null, 'Open'),
    h(ModalPortal, null, h(ModalContent, null, 'hi'))
  )
)
assert.match(html, /Open/)
function Hook() {
  return h('span', null, String(useModal({ open: true }).isOpen))
}
assert.match(renderToString(h(Hook)), /false/)
console.log('SSR ok')
