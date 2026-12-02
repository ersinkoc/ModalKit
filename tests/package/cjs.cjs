// Runs against the installed package (scripts/check-package.mjs) via require().
const assert = require('node:assert/strict')
const core = require('@oxog/modalkit')
const react = require('@oxog/modalkit/react')

assert.equal(typeof core.createModal, 'function')
assert.equal(typeof react.Modal, 'function')
assert.equal(typeof react.useModal, 'function')
const modal = core.createModal({ defaultOpen: true })
assert.equal(modal.isOpen(), true)
// Without a DOM the modal is not added to the global stack
assert.equal(core.modalStack.count(), 0)
modal.destroy()
assert.equal(modal.isOpen(), false)
assert.equal(core.modalStack.count(), 0)
console.log('CJS ok')
