// Runs against the installed package (scripts/check-package.mjs) in happy-dom.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

// happy-dom is a dev dependency of this repo, not of the scratch project the
// archive is installed into: resolve it from the repo's package.json, which
// `npm run test:package` exposes as npm_package_json.
const repoManifest =
  (process.env.PACKAGE_ROOT && `${process.env.PACKAGE_ROOT}/package.json`) ||
  process.env.npm_package_json ||
  `${process.cwd()}/package.json`
const fromRoot = createRequire(repoManifest)
const { Window } = await import(pathToFileURL(fromRoot.resolve('happy-dom')).href)
const win = new Window({ url: 'http://localhost/' })
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'Node',
  'KeyboardEvent',
  'MouseEvent',
  'FocusEvent',
  'Event',
  'ShadowRoot',
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value: key === 'window' ? win : win[key],
  })
}
globalThis.getComputedStyle = win.getComputedStyle.bind(win)
globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(0), 0)
globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const tick = () => new Promise((resolve) => setTimeout(resolve, 10))

const { createModal, modalStack, scrollLock } = await import('@oxog/modalkit')
const React = await import('react')
const { createRoot } = await import('react-dom/client')
const { Modal, ModalPortal, ModalOverlay, ModalContainer, ModalContent, modals } =
  await import('@oxog/modalkit/react')
const h = React.createElement

// Both entry points share one core: dialogs opened through the React entry
// are visible to the core modal stack and scroll lock.
const pending = modals.confirm('Continue?')
assert.equal(modalStack.count(), 1)
assert.equal(scrollLock.isLocked(), true)
await tick()
document.querySelectorAll('button')[1].click()
assert.equal(await pending, true)
assert.equal(modalStack.count(), 0)
assert.equal(scrollLock.isLocked(), false)

// Overlay click closes a focus-trapped modal; focus returns to the opener
const opener = document.createElement('button')
document.body.appendChild(opener)
opener.focus()
const modal = createModal()
modal.open()
const overlay = document.createElement('div')
const content = document.createElement('div')
content.innerHTML = '<button id="inside">inside</button>'
overlay.appendChild(content)
document.body.appendChild(overlay)
const overlayProps = modal.getOverlayProps()
overlayProps.ref(overlay)
overlay.addEventListener('click', overlayProps.onClick)
modal.getContentProps().ref(content)
await tick()
assert.equal(document.activeElement?.id, 'inside')
overlay.click()
assert.equal(modal.isOpen(), false)
assert.equal(document.activeElement, opener)

// React adapter under StrictMode keeps a defaultOpen modal open
const host = document.createElement('div')
document.body.appendChild(host)
const root = createRoot(host)
const changes = []
await React.act(async () => {
  root.render(
    h(
      React.StrictMode,
      null,
      h(
        Modal,
        { defaultOpen: true, onOpenChange: (open) => changes.push(open) },
        h(
          ModalPortal,
          null,
          h(
            ModalOverlay,
            null,
            h(ModalContainer, null, h(ModalContent, null, h('button', null, 'ok')))
          )
        )
      )
    )
  )
})
assert.ok(document.querySelector('[role="dialog"]'))
assert.deepEqual(changes, [])
assert.equal(modalStack.count(), 1)
await React.act(async () => root.unmount())
await tick()
assert.equal(modalStack.count(), 0)
assert.equal(scrollLock.isLocked(), false)
console.log(`DOM + React ${React.version} ok`)
process.exit(0)
