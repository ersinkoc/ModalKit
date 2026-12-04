/**
 * Regression tests for focus, stacking and scroll-lock bugs found in 1.0.1.
 * Each test mounts the props getters onto real DOM nodes the way a headless
 * consumer would.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createModal } from '../../../src/core/modal'
import { modalStack } from '../../../src/core/stack'
import { scrollLock, resetScrollLock } from '../../../src/features/scroll-lock'
import type { Modal } from '../../../src/types'
import * as dom from '../../../src/utils/dom'

function frame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5))
}

function mount(modal: Modal, html: string) {
  const overlay = document.createElement('div')
  const container = document.createElement('div')
  const content = document.createElement('div')
  overlay.appendChild(container)
  container.appendChild(content)
  content.innerHTML = html
  document.body.appendChild(overlay)

  const overlayProps = modal.getOverlayProps()
  overlayProps.ref(overlay)
  overlay.addEventListener('click', overlayProps.onClick)
  const containerProps = modal.getContainerProps()
  containerProps.ref(container)
  container.addEventListener('click', containerProps.onClick)
  const contentProps = modal.getContentProps()
  content.setAttribute('role', contentProps.role)
  content.setAttribute('aria-modal', 'true')
  content.tabIndex = -1
  content.addEventListener('keydown', contentProps.onKeyDown)
  contentProps.ref(content)
  return { overlay, container, content }
}

function pressTab(shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey,
    bubbles: true,
    cancelable: true,
  })
  ;(document.activeElement ?? document.body).dispatchEvent(event)
  return event
}

function byId(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement
}

describe('modal regressions', () => {
  beforeEach(() => {
    vi.useRealTimers()
    modalStack.closeAll()
    resetScrollLock()
    document.body.innerHTML = ''
  })

  afterEach(() => {
    modalStack.closeAll()
    resetScrollLock()
    document.body.innerHTML = ''
  })

  it('closes on overlay click while the focus trap is active (default config)', async () => {
    const modal = createModal()
    modal.open()
    const { overlay } = mount(modal, '<button>ok</button>')
    await frame()

    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(modal.isOpen()).toBe(false)
  })

  it('lets Tab move inside the top-most of two stacked modals', async () => {
    const a = createModal()
    a.open()
    mount(a, '<button id="a1">a1</button><button id="a2">a2</button>')
    await frame()
    const b = createModal()
    b.open()
    mount(b, '<button id="b1">b1</button><button id="b2">b2</button>')
    await frame()

    expect(document.activeElement).toBe(byId('b1'))
    // Tab from b1 is not the wrap point: the browser default must run
    expect(pressTab().defaultPrevented).toBe(false)
    byId('b2').focus()
    expect(document.activeElement).toBe(byId('b2'))
    // Tab from the last element wraps within B, not into A
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(byId('b1'))

    b.close()
    // The lower trap is active again
    expect(document.activeElement).toBe(byId('a1'))
    byId('a2').focus()
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(byId('a1'))
    a.close()
  })

  it('restores focus to each opener when stacked modals close', async () => {
    const trigger = document.createElement('button')
    trigger.id = 'trigger'
    document.body.appendChild(trigger)
    trigger.focus()

    const a = createModal()
    a.open()
    mount(a, '<button id="a1">a1</button>')
    await frame()
    const b = createModal()
    b.open()
    mount(b, '<button id="b1">b1</button>')
    await frame()

    b.close()
    expect(document.activeElement).toBe(byId('a1'))
    a.close()
    expect(document.activeElement).toBe(trigger)
  })

  it('does not restore focus when restoreFocus is false', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const modal = createModal({ restoreFocus: false })
    modal.open()
    mount(modal, '<button id="m1">m1</button>')
    await frame()
    expect(document.activeElement).toBe(byId('m1'))
    modal.close()
    expect(document.activeElement).not.toBe(trigger)
  })

  it('still traps focus when autoFocus is false', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const modal = createModal({ autoFocus: false })
    modal.open()
    const { content } = mount(modal, '<button id="m1">m1</button><button id="m2">m2</button>')
    await frame()

    // Focus moves into the dialog (its container), not to the first button
    expect(document.activeElement).toBe(content)
    byId('m2').focus()
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(byId('m1'))
    modal.close()
  })

  it('focuses the first element on open when trapFocus is false', async () => {
    const modal = createModal({ trapFocus: false })
    modal.open()
    mount(modal, '<button id="m1">m1</button>')
    await frame()
    expect(document.activeElement).toBe(byId('m1'))
    modal.close()
  })

  it('does not activate a trap when closed before the next frame', async () => {
    const modal = createModal()
    modal.open()
    mount(modal, '<button id="m1">m1</button>')
    modal.close()
    await frame()

    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()
    expect(document.activeElement).toBe(outside)
  })

  it('locks scroll for defaultOpen and never releases another modal’s lock', () => {
    const a = createModal()
    a.open()
    const b = createModal({ defaultOpen: true })
    expect(b.isOpen()).toBe(true)
    expect(modalStack.count()).toBe(2)

    b.close()
    expect(a.isOpen()).toBe(true)
    expect(scrollLock.isLocked()).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')

    a.close()
    expect(scrollLock.isLocked()).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('does not call onOpen/onOpenChange for defaultOpen', () => {
    const onOpen = vi.fn()
    const onOpenChange = vi.fn()
    const modal = createModal({ defaultOpen: true, onOpen, onOpenChange })
    expect(modal.isOpen()).toBe(true)
    expect(onOpen).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    modal.close()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('releases its scroll lock even if preventScroll changed while open', () => {
    const modal = createModal()
    modal.open()
    modal.setConfig({ preventScroll: false })
    modal.close()
    expect(scrollLock.isLocked()).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('applies setConfig({ closeOnEscape }) and a new onEscapeKeyDown', async () => {
    const modal = createModal()
    modal.open()
    const { content } = mount(modal, '<button>ok</button>')
    await frame()
    const onEscapeKeyDown = vi.fn()
    modal.setConfig({ closeOnEscape: false, onEscapeKeyDown })

    content.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    )
    expect(onEscapeKeyDown).toHaveBeenCalledTimes(1)
    expect(modal.isOpen()).toBe(true)
    modal.close()
  })

  it('closes only the top-most modal on Escape', async () => {
    const a = createModal()
    a.open()
    const { content: contentA } = mount(a, '<button>a</button>')
    // B rendered inside A (e.g. no portal): the key event bubbles through both
    const b = createModal()
    b.open()
    const { content: contentB } = mount(b, '<button id="b1">b</button>')
    contentA.appendChild(contentB.parentElement!.parentElement!)
    await frame()

    byId('b1').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    )
    expect(b.isOpen()).toBe(false)
    expect(a.isOpen()).toBe(true)
    a.close()
  })

  it('honours closeOnStackedOpen', () => {
    const a = createModal({ closeOnStackedOpen: true })
    a.open()
    const b = createModal()
    b.open()
    expect(a.isOpen()).toBe(false)
    expect(modalStack.getAll()).toEqual([b])
    expect(scrollLock.isLocked()).toBe(true)
    b.close()
    expect(scrollLock.isLocked()).toBe(false)
  })

  it('honours stackable: false', () => {
    const a = createModal()
    const b = createModal()
    a.open()
    b.open()
    const c = createModal({ stackable: false })
    c.open()
    expect(a.isOpen()).toBe(false)
    expect(b.isOpen()).toBe(false)
    expect(modalStack.getAll()).toEqual([c])
    c.close()
  })

  it('reports an unmounted idle state after destroy during an exit animation', () => {
    vi.useFakeTimers()
    const modal = createModal({ animated: true, animationDuration: 100 })
    modal.open()
    vi.advanceTimersByTime(100)
    modal.destroy()
    expect(modal.getState()).toMatchObject({ open: false, mounted: false, animationState: 'idle' })
    vi.useRealTimers()
  })

  it('re-creates the trap when the content element is replaced while open', async () => {
    const modal = createModal()
    modal.open()
    mount(modal, '<button id="old">old</button>')
    await frame()
    const { content } = mount(modal, '<button id="n1">n1</button><button id="n2">n2</button>')
    await frame()
    expect(document.activeElement).toBe(byId('n1'))
    byId('n2').focus()
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(byId('n1'))
    expect(content.contains(document.activeElement)).toBe(true)
    modal.close()
  })

  it('does not move focus out of another open modal when a lower one closes', async () => {
    const a = createModal()
    a.open()
    mount(a, '<button id="a1">a1</button>')
    await frame()
    const b = createModal()
    b.open()
    mount(b, '<button id="b1">b1</button>')
    await frame()
    a.close()
    expect(document.activeElement).toBe(byId('b1'))
    b.close()
  })

  it('focuses initialFocusRef when trapFocus is false', async () => {
    const modal = createModal({
      trapFocus: false,
      initialFocusRef: () => document.getElementById('m2'),
    })
    modal.open()
    mount(modal, '<button id="m1">m1</button><button id="m2">m2</button>')
    await frame()
    expect(document.activeElement).toBe(byId('m2'))
    modal.close()
  })

  it('moves focus to finalFocusRef on close', async () => {
    const target = document.createElement('button')
    document.body.appendChild(target)
    const modal = createModal({ finalFocusRef: target })
    modal.open()
    mount(modal, '<button id="m1">m1</button>')
    await frame()
    modal.close()
    expect(document.activeElement).toBe(target)
  })

  it('traps focus into content rendered before the modal opened', async () => {
    const modal = createModal()
    mount(modal, '<button id="m1">m1</button>')
    modal.open()
    await frame()
    expect(document.activeElement).toBe(byId('m1'))
    modal.close()
  })

  it('ignores a backdrop click whose press started inside the content', () => {
    const modal = createModal({ animated: false, closeOnOverlayClick: true })
    modal.open()
    const { container } = mount(modal, '<p id="text">Select me</p>')

    // The browser fires the click on the common ancestor of mousedown and mouseup
    byId('text').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    container.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(modal.isOpen()).toBe(true)

    container.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    container.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(modal.isOpen()).toBe(false)
  })

  it('ignores a backdrop click whose press was released inside the content', () => {
    const onOverlayClick = vi.fn()
    const modal = createModal({ animated: false, onOverlayClick })
    modal.open()
    const { container } = mount(modal, '<p id="text">Text</p>')

    // Pressed on the backdrop, released in the content: the click goes to the container
    container.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    byId('text').dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    container.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(onOverlayClick).not.toHaveBeenCalled()
    expect(modal.isOpen()).toBe(true)

    container.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    container.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    container.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(modal.isOpen()).toBe(false)
  })

  it('keeps focus in a focus-trapped modal when its backdrop is pressed', () => {
    const press = (target: Element) => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      return event.defaultPrevented
    }
    const modal = createModal({ animated: false, closeOnOverlayClick: false })
    modal.open()
    const { container } = mount(modal, '<p id="text">Text</p>')
    // The press would move focus to the page: only its default action is prevented
    expect(press(container)).toBe(true)
    // Presses in the content (text selection, controls) are left alone
    expect(press(byId('text'))).toBe(false)
    modal.close()

    const untrapped = createModal({ animated: false, trapFocus: false })
    untrapped.open()
    const dom = mount(untrapped, '<p>Text</p>')
    expect(press(dom.container)).toBe(false)
    untrapped.close()
  })

  it('returns focus to the page when modals are closed bottom-first', () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const config = { animated: false, trapFocus: false, autoFocus: false }
    const parent = createModal(config)
    parent.open()
    const parentDom = mount(parent, '<button id="inner">Delete</button>')
    byId('inner').focus()
    const child = createModal(config)
    child.open()
    const childDom = mount(child, '<button id="confirm">Confirm</button>')
    byId('confirm').focus()

    parent.close()
    parentDom.overlay.remove()
    child.close()
    childDom.overlay.remove()
    expect(document.activeElement).toBe(trigger)
  })

  it('references a description only once one is registered', () => {
    const modal = createModal({ id: 'described' })
    expect(modal.getContentProps()['aria-describedby']).toBeUndefined()

    // Content props read (and applied) before the description: linked on mount
    const contentProps = modal.getContentProps()
    const content = document.createElement('div')
    content.innerHTML = `<p id="${modal.getDescriptionProps().id}">Details</p>`
    document.body.appendChild(content)
    contentProps.ref(content)
    expect(content.getAttribute('aria-describedby')).toBe('described-description')
    expect(modal.getContentProps()['aria-describedby']).toBe('described-description')
  })

  it('attaches a modal opened without a DOM on first use in the browser', () => {
    const noDom = vi.spyOn(dom, 'isBrowser').mockReturnValue(false)
    const initiallyOpen = createModal({ defaultOpen: true, animated: false })
    const opened = createModal({ animated: false })
    opened.open()
    noDom.mockRestore()
    expect(modalStack.count()).toBe(0)

    // its content mounts
    const content = document.createElement('div')
    document.body.appendChild(content)
    initiallyOpen.getContentProps().ref(content)
    expect(modalStack.count()).toBe(1)
    expect(scrollLock.isLocked()).toBe(true)

    // open() is called
    opened.open()
    expect(modalStack.getTopMost()).toBe(opened)

    initiallyOpen.close()
    opened.close()
    expect(modalStack.count()).toBe(0)
    expect(scrollLock.isLocked()).toBe(false)
  })

  it('uses the default for an option given as undefined (createModal and setConfig)', () => {
    const modal = createModal({
      trapFocus: undefined,
      autoFocus: undefined,
      restoreFocus: undefined,
      preventScroll: undefined,
      closeOnOverlayClick: undefined,
    })
    expect(modal.getConfig()).toMatchObject({
      trapFocus: true,
      autoFocus: true,
      restoreFocus: true,
      preventScroll: true,
      closeOnOverlayClick: true,
    })
    modal.setConfig({ preventScroll: false })
    expect(modal.getConfig().preventScroll).toBe(false)
    modal.setConfig({ preventScroll: undefined })
    expect(modal.getConfig().preventScroll).toBe(true)
    modal.destroy()
  })
})
