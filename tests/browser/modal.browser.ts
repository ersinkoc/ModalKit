/**
 * Real-browser checks (Chromium): trusted keyboard and mouse input, sequential
 * focus navigation (including into iframes), real scrollbars and layout.
 * Run with `npm run test:browser`.
 */
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import { createModal, modalStack } from '../../src/index'
import type { Modal, ModalConfig } from '../../src/index'
import { resetScrollLock } from '../../src/features/scroll-lock'

declare module 'vitest/browser' {
  interface BrowserCommands {
    mouse(action: 'down' | 'move' | 'up', x: number, y: number, steps?: number): Promise<void>
  }
}

let mouseDown = false

/** Page content around the modals: something to tab to before and after them. */
let host: HTMLElement

beforeEach(() => {
  document.body.innerHTML = `
    <button id="before">before</button>
    <div id="modals"></div>
    <button id="after">after</button>
  `
  host = document.getElementById('modals')!
})

afterEach(async () => {
  if (mouseDown) await commands.mouse('up', 0, 0)
  mouseDown = false
  modalStack.closeAll()
  resetScrollLock()
  window.getSelection()?.removeAllRanges()
  document.body.replaceChildren()
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('style')
  window.scrollTo(0, 0)
})

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1))
    step(count)
  })

async function mouse(action: 'down' | 'move' | 'up', x: number, y: number, steps = 1) {
  await commands.mouse(action, x, y, steps)
  if (action === 'down') mouseDown = true
  if (action === 'up') mouseDown = false
  await frames()
}

const byId = (id: string) => document.getElementById(id)!

interface Mounted {
  root: HTMLElement
  overlay: HTMLElement
  container: HTMLElement
  content: HTMLElement
}

/**
 * Render an open modal with the props getters (like a framework adapter would)
 * and remove it from the DOM when it unmounts.
 */
async function render(modal: Modal, html: string): Promise<Mounted> {
  const root = document.createElement('div')
  const overlay = document.createElement('div')
  const container = document.createElement('div')
  const content = document.createElement('div')
  root.setAttribute('data-modalkit-portal', '')
  content.innerHTML = html
  content.style.cssText = 'background:white;width:300px;padding:16px'

  const overlayProps = modal.getOverlayProps()
  Object.assign(overlay.style, overlayProps.style, { background: 'rgba(0,0,0,.3)' })
  overlay.addEventListener('click', overlayProps.onClick)
  const containerProps = modal.getContainerProps()
  Object.assign(container.style, containerProps.style)
  container.addEventListener('click', containerProps.onClick)
  const contentProps = modal.getContentProps()
  content.setAttribute('role', contentProps.role)
  content.setAttribute('aria-modal', 'true')
  content.tabIndex = contentProps.tabIndex
  content.addEventListener('keydown', contentProps.onKeyDown)

  container.append(content)
  root.append(overlay, container)
  host.append(root)
  overlayProps.ref(overlay)
  containerProps.ref(container)
  contentProps.ref(content)
  const unsubscribe = modal.subscribe((state) => {
    if (!state.mounted) {
      unsubscribe()
      root.remove()
    }
  })
  // Focus moves in on the next frame.
  await frames()
  return { root, overlay, container, content }
}

async function open(html: string, config: ModalConfig = {}) {
  const modal = createModal(config)
  modal.open()
  const mounted = await render(modal, html)
  return { modal, ...mounted }
}

/** The focused element, looking into same-origin iframes: `id` or `frame>id`. */
function focused(): string {
  const active = document.activeElement
  if (active instanceof HTMLIFrameElement) {
    const inner = active.contentDocument?.activeElement
    return `${active.id}>${inner?.id || inner?.tagName.toLowerCase()}`
  }
  return active?.id || active?.tagName.toLowerCase() || 'none'
}

async function tab(shift = false) {
  await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}')
  await frames(1)
}

const iframe = (id: string) =>
  `<iframe id="${id}" style="width:200px;height:60px" srcdoc="<button id='x'>x</button><button id='y'>y</button>"></iframe>`

async function loaded(frame: HTMLIFrameElement) {
  if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.getElementById('x'))
    return
  await new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }))
}

test('Tab and Shift+Tab cycle through the modal, through an iframe inside it', async () => {
  const { content } = await open(
    `<button id="a">a</button>${iframe('frame')}<input id="b"><a id="c" href="#">c</a>`
  )
  await loaded(content.querySelector('iframe')!)
  expect(focused()).toBe('a')

  const forward: string[] = []
  for (let i = 0; i < 6; i++) {
    await tab()
    forward.push(focused())
  }
  expect(forward).toEqual(['frame>x', 'frame>y', 'b', 'c', 'a', 'frame>x'])

  const backward: string[] = []
  for (let i = 0; i < 6; i++) {
    await tab(true)
    backward.push(focused())
  }
  expect(backward).toEqual(['a', 'c', 'b', 'frame>y', 'frame>x', 'a'])
})

test('Tab and Shift+Tab out of an iframe at either end of the modal wrap around', async () => {
  const { content } = await open(`${iframe('first')}<button id="mid">mid</button>${iframe('last')}`)
  for (const frame of content.querySelectorAll('iframe')) await loaded(frame)

  // Forwards out of the last iframe: back to the start of the modal.
  byId('mid').focus()
  await tab()
  expect(focused()).toBe('last>x')
  await tab()
  expect(focused()).toBe('last>y')
  await tab()
  expect(focused()).toMatch(/^first>/)
  expect(content.contains(document.activeElement)).toBe(true)

  // Backwards out of the first iframe: to the end of the modal.
  byId('mid').focus()
  await tab(true)
  expect(focused()).toBe('first>y')
  await tab(true)
  expect(focused()).toBe('first>x')
  await tab(true)
  expect(focused()).toMatch(/^last>/)
  expect(content.contains(document.activeElement)).toBe(true)
})

test('clicking the backdrop of a modal that stays open keeps focus (and Escape) in it', async () => {
  const { modal } = await open(`<button id="a">a</button><button id="b">b</button>`, {
    closeOnOverlayClick: false,
  })
  await userEvent.click(byId('b'))
  expect(focused()).toBe('b')
  await mouse('down', 10, 10)
  await mouse('up', 10, 10)
  expect(modal.isOpen()).toBe(true)
  expect(focused()).toBe('b')
  // Escape is handled by the content: it only works while focus is inside.
  await userEvent.keyboard('{Escape}')
  expect(modal.isOpen()).toBe(false)
})

test('focus returns to the opener on close, also for nested modals closed in order', async () => {
  const opener = byId('before')
  await userEvent.click(opener)
  expect(focused()).toBe('before')
  const a = await open(`<button id="a1">a1</button><button id="open-b">open b</button>`)
  expect(focused()).toBe('a1')
  await userEvent.click(byId('open-b'))
  const b = await open(`<button id="b1">b1</button>`)
  expect(focused()).toBe('b1')

  await userEvent.keyboard('{Escape}')
  expect(b.modal.isOpen()).toBe(false)
  expect(focused()).toBe('open-b')
  await userEvent.keyboard('{Escape}')
  expect(a.modal.isOpen()).toBe(false)
  expect(focused()).toBe('before')
})

test('focus returns to the first opener when nested modals close out of order', async () => {
  await userEvent.click(byId('before'))
  const a = await open(`<button id="a1">a1</button><button id="open-b">open b</button>`)
  await userEvent.click(byId('open-b'))
  const b = await open(`<button id="b1">b1</button><button id="b2">b2</button>`)
  await tab()
  expect(focused()).toBe('b2')

  // The lower modal goes away first (its opener inside it is removed with it).
  a.modal.close()
  await frames()
  expect(a.root.isConnected).toBe(false)
  expect(focused()).toBe('b2')
  // The trap of the remaining modal still works.
  await tab()
  expect(focused()).toBe('b1')

  await userEvent.keyboard('{Escape}')
  expect(b.modal.isOpen()).toBe(false)
  expect(focused()).toBe('before')
})

test('Escape closes only the top-most modal', async () => {
  const a = await open(`<button id="a1">a1</button><button id="open-b">open b</button>`)
  await userEvent.click(byId('open-b'))
  const b = await open(`<input id="b1">`)
  expect(focused()).toBe('b1')

  await userEvent.keyboard('{Escape}')
  expect(b.modal.isOpen()).toBe(false)
  expect(a.modal.isOpen()).toBe(true)
  expect(focused()).toBe('open-b')

  // A top modal that ignores Escape does not let the one below close.
  const c = await open(`<button id="c1">c1</button>`, { closeOnEscape: false })
  expect(focused()).toBe('c1')
  await userEvent.keyboard('{Escape}')
  expect(c.modal.isOpen()).toBe(true)
  expect(a.modal.isOpen()).toBe(true)
  c.modal.close()
  await frames()

  await userEvent.keyboard('{Escape}')
  expect(a.modal.isOpen()).toBe(false)
  expect(modalStack.count()).toBe(0)
})

/** A tall page with a full-width bar, scrolled down. */
async function scrolledPage() {
  const bar = document.createElement('div')
  bar.id = 'bar'
  bar.style.cssText = 'height:20px;background:teal'
  const tall = document.createElement('div')
  tall.style.height = '3000px'
  document.body.prepend(bar, tall)
  window.scrollTo(0, 400)
  await frames()
  return bar
}

const scrollbar = () => window.innerWidth - document.documentElement.clientWidth

test('scroll lock: no layout shift, no wheel scrolling, inline styles and scroll restored', async () => {
  document.body.style.cssText = 'margin:0;padding-right:3px;overflow:visible'
  const original = document.body.style.cssText
  const bar = await scrolledPage()
  expect(scrollbar()).toBeGreaterThan(0)
  const width = bar.getBoundingClientRect().width
  const scrollY = window.scrollY
  expect(scrollY).toBe(400)

  const a = await open(`<button>a</button>`)
  // The scrollbar is gone, but the content did not move or widen.
  expect(scrollbar()).toBe(0)
  expect(bar.getBoundingClientRect().width).toBe(width)
  await userEvent.wheel(document.body, { delta: { y: 300 } })
  await frames()
  expect(window.scrollY).toBe(scrollY)

  // Stacked modals share the lock.
  const b = await open(`<button>b</button>`)
  b.modal.close()
  expect(scrollbar()).toBe(0)
  a.modal.close()
  await frames()
  expect(document.body.style.cssText).toBe(original)
  expect(scrollbar()).toBeGreaterThan(0)
  expect(bar.getBoundingClientRect().width).toBe(width)
  expect(window.scrollY).toBe(scrollY)
})

test('scroll lock: no layout shift with a stable scrollbar gutter', async () => {
  document.documentElement.style.scrollbarGutter = 'stable'
  document.body.style.margin = '0'
  const bar = await scrolledPage()
  expect(scrollbar()).toBeGreaterThan(0)
  const width = bar.getBoundingClientRect().width

  const { modal } = await open(`<button>a</button>`)
  expect(bar.getBoundingClientRect().width).toBe(width)
  modal.close()
  expect(bar.getBoundingClientRect().width).toBe(width)
})

/** Centre of the first text node of an element, for a real text selection. */
function textPoint(element: Element) {
  const range = document.createRange()
  range.selectNodeContents(element)
  const rect = range.getClientRects()[0]!
  return { x: rect.left + 2, y: rect.top + rect.height / 2 }
}

test('a text selection dragged out onto the backdrop does not close the modal', async () => {
  const onOverlayClick = vi.fn()
  const { modal, content } = await open(
    `<p id="text">Some selectable text in the dialog body.</p><button>ok</button>`,
    { onOverlayClick }
  )
  const start = textPoint(byId('text'))
  const box = content.getBoundingClientRect()
  await mouse('down', start.x, start.y)
  await mouse('move', box.right + 60, box.bottom + 60, 10)
  await mouse('up', box.right + 60, box.bottom + 60)
  expect(window.getSelection()?.toString()).toContain('Some selectable')
  expect(modal.isOpen()).toBe(true)
  expect(onOverlayClick).not.toHaveBeenCalled()

  // A real click on the backdrop still closes it.
  await mouse('down', 10, 10)
  await mouse('up', 10, 10)
  expect(onOverlayClick).toHaveBeenCalledTimes(1)
  expect(modal.isOpen()).toBe(false)
})

test('a press on the backdrop released inside the content does not close the modal', async () => {
  const onOverlayClick = vi.fn()
  const { modal, content } = await open(`<p id="text">Text</p>`, { onOverlayClick })
  const target = center(content)
  await mouse('down', 10, 10)
  await mouse('move', target.x, target.y, 10)
  await mouse('up', target.x, target.y)
  expect(onOverlayClick).not.toHaveBeenCalled()
  expect(modal.isOpen()).toBe(true)
})

function center(element: Element) {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}
