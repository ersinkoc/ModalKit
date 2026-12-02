import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createFocusTrap } from '../../../src/features/focus-trap'
import {
  getFocusableElements,
  isFocusable,
  containsComposed,
  captureFocus,
  restoreFocusState,
  saveFocus,
  restoreFocus,
} from '../../../src/utils/focus'

function pressTab(shiftKey = false, target?: Element): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey,
    bubbles: true,
    composed: true,
    cancelable: true,
  })
  ;(target ?? document.activeElement ?? document.body).dispatchEvent(event)
  return event
}

describe('focusable detection', () => {
  let container: HTMLDivElement

  beforeEach(() => {
    vi.useRealTimers()
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    container.remove()
  })

  const excluded: Record<string, string> = {
    'a[href] with tabindex=-1': '<a href="#" tabindex="-1">x</a>',
    'button with negative tabindex': '<button tabindex="-2">x</button>',
    'disabled button with tabindex=0': '<button disabled tabindex="0">x</button>',
    'input in a disabled fieldset': '<fieldset disabled><input></fieldset>',
    'input in a nested disabled fieldset legend':
      '<fieldset disabled><legend>l</legend><fieldset disabled><legend><input></legend></fieldset></fieldset>',
    'input inside [inert]': '<div inert><input></div>',
    'button inside [hidden]': '<div hidden><button>x</button></div>',
    'hidden input': '<input type="hidden">',
    'contenteditable=false': '<div contenteditable="false">x</div>',
  }

  for (const [name, html] of Object.entries(excluded)) {
    it(`excludes ${name}`, () => {
      container.innerHTML = html
      expect(getFocusableElements(container)).toEqual([])
    })
  }

  const included: Record<string, string> = {
    'contenteditable=""': '<div contenteditable="">x</div>',
    'contenteditable=plaintext-only': '<div contenteditable="plaintext-only">x</div>',
    iframe: '<iframe></iframe>',
    'input in the first legend of a disabled fieldset':
      '<fieldset disabled><legend><input></legend></fieldset>',
    'hidden=until-found content': '<div hidden="until-found"><button>x</button></div>',
  }

  for (const [name, html] of Object.entries(included)) {
    it(`includes ${name}`, () => {
      container.innerHTML = html
      expect(getFocusableElements(container)).toHaveLength(1)
    })
  }

  it('isFocusable rejects a plain div', () => {
    const div = document.createElement('div')
    container.appendChild(div)
    expect(isFocusable(div)).toBe(false)
  })

  it('containsComposed crosses shadow roots', () => {
    const host = document.createElement('div')
    container.appendChild(host)
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML = '<button>in</button>'
    const inner = root.querySelector('button')!
    expect(container.contains(inner)).toBe(false)
    expect(containsComposed(container, inner)).toBe(true)
    expect(containsComposed(container, document.body)).toBe(false)
    expect(containsComposed(null, inner)).toBe(false)
  })

  it('captureFocus/restoreFocusState keep independent snapshots', () => {
    container.innerHTML = '<button id="one">1</button><button id="two">2</button>'
    const one = container.querySelector<HTMLElement>('#one')!
    const two = container.querySelector<HTMLElement>('#two')!
    one.focus()
    const first = captureFocus()
    two.focus()
    const second = captureFocus()
    restoreFocusState(second)
    expect(document.activeElement).toBe(two)
    restoreFocusState(first)
    expect(document.activeElement).toBe(one)
    restoreFocusState(null)
    expect(document.activeElement).toBe(one)
  })

  it('legacy saveFocus/restoreFocus still work', () => {
    container.innerHTML = '<button id="one">1</button><button id="two">2</button>'
    const one = container.querySelector<HTMLElement>('#one')!
    one.focus()
    saveFocus()
    container.querySelector<HTMLElement>('#two')!.focus()
    restoreFocus()
    expect(document.activeElement).toBe(one)
  })
})

describe('focus trap regressions', () => {
  let container: HTMLDivElement

  beforeEach(() => {
    vi.useRealTimers()
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    container.remove()
  })

  it('brings focus that left backwards (e.g. Shift+Tab out of an iframe) to the last tab stop', () => {
    container.innerHTML = '<button id="first">1</button><button id="last">2</button>'
    const before = document.createElement('button')
    const after = document.createElement('button')
    container.before(before)
    container.after(after)
    const trap = createFocusTrap({ container })
    trap.activate()
    // Key events inside an iframe never reach the trap: only the focus move is seen
    before.focus()
    expect(document.activeElement?.id).toBe('last')
    after.focus()
    expect(document.activeElement?.id).toBe('first')
    trap.deactivate()
    before.remove()
    after.remove()
  })

  it('wraps from the real last tab stop when non-tabbable elements follow it', () => {
    container.innerHTML =
      '<button id="first">1</button><button id="last">2</button>' +
      '<a href="#" tabindex="-1">x</a><button disabled tabindex="0">y</button>' +
      '<div inert><input></div><fieldset disabled><input></fieldset>'
    const trap = createFocusTrap({ container })
    trap.activate()
    container.querySelector<HTMLElement>('#last')!.focus()
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement?.id).toBe('first')
    trap.deactivate()
  })

  it('Shift+Tab from the focused container goes to the last tab stop', () => {
    container.innerHTML = '<button id="first">1</button><button id="last">2</button>'
    const trap = createFocusTrap({ container, initialFocus: container })
    trap.activate()
    expect(document.activeElement).toBe(container)
    expect(pressTab(true).defaultPrevented).toBe(true)
    expect(document.activeElement?.id).toBe('last')
    trap.deactivate()
  })

  it('keeps focus on the container when there is nothing to tab to', () => {
    container.innerHTML = '<p>text only</p>'
    const trap = createFocusTrap({ container })
    trap.activate()
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(container)
    trap.deactivate()
  })

  it('does not hijack Tab from an element inside a shadow root in the trap', () => {
    container.innerHTML =
      '<button id="first">1</button><span id="host"></span><button id="last">2</button>'
    const host = container.querySelector('#host')!
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML = '<button>inner</button>'
    const inner = root.querySelector('button')!
    const trap = createFocusTrap({ container })
    trap.activate()
    inner.focus()
    expect(pressTab(false, inner).defaultPrevented).toBe(false)
    trap.deactivate()
  })

  it('initialFocus: false keeps focus that is already inside', () => {
    container.innerHTML = '<button id="first">1</button><button id="second">2</button>'
    container.querySelector<HTMLElement>('#second')!.focus()
    const trap = createFocusTrap({ container, initialFocus: false })
    trap.activate()
    expect(document.activeElement?.id).toBe('second')
    trap.deactivate()
  })

  it('returnFocusOnDeactivate: false leaves focus where it is', () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()
    container.innerHTML = '<button id="first">1</button>'
    const trap = createFocusTrap({ container, returnFocusOnDeactivate: false })
    trap.activate()
    trap.deactivate()
    expect(document.activeElement?.id).toBe('first')
    outside.remove()
  })

  it('suspends the lower trap while a nested trap is active', () => {
    container.innerHTML = '<button id="a1">a1</button><button id="a2">a2</button>'
    const nested = document.createElement('div')
    nested.innerHTML = '<button id="b1">b1</button><button id="b2">b2</button>'
    document.body.appendChild(nested)

    const outer = createFocusTrap({ container })
    outer.activate()
    const inner = createFocusTrap({ container: nested })
    inner.activate()
    expect(document.activeElement?.id).toBe('b1')

    // Clicks inside the nested trap are not blocked by the outer trap
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    nested.querySelector('#b2')!.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(false)

    // Deactivating the outer trap first keeps the nested one in charge
    outer.deactivate()
    nested.querySelector<HTMLElement>('#b2')!.focus()
    expect(pressTab().defaultPrevented).toBe(true)
    expect(document.activeElement?.id).toBe('b1')
    inner.deactivate()
    nested.remove()
  })

  it('pulls focus back to the container when it has no tab stops', () => {
    container.innerHTML = '<p>text</p>'
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const trap = createFocusTrap({ container })
    trap.activate()
    outside.focus()
    expect(document.activeElement).toBe(container)
    trap.deactivate()
    outside.remove()
  })
})
