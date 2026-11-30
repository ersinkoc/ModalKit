// Runs against the installed package (scripts/check-package.mjs) via require().
const assert = require('node:assert/strict')
const core = require('@oxog/modalkit')
const react = require('@oxog/modalkit/react')

assert.equal(typeof core.createModal, 'function')
assert.equal(typeof react.Modal, 'function')
assert.equal(typeof react.useModal, 'function')
const modal = core.createModal({ defaultOpen: true })
assert.equal(core.modalStack.count(), 1)
modal.destroy()
assert.equal(core.modalStack.count(), 0)
console.log('CJS ok')
