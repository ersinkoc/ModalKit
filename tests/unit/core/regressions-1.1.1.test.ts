/**
 * Regressions fixed in 1.1.1 (core and built-in dialogs)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createModal } from '../../../src/core/modal'
import { modalStack } from '../../../src/core/stack'
import { confirm } from '../../../src/dialogs/confirm'
import { alert } from '../../../src/dialogs/alert'
import { prompt } from '../../../src/dialogs/prompt'

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))
const last = <T extends Element = HTMLElement>(selector: string) =>
  Array.from(document.querySelectorAll<T & Element>(selector)).pop() as T
const clickEl = (el: Element) =>
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

async function settleAfterOverlayClick<T>(promise: Promise<T>, target: string) {
  await tick()
  clickEl(last(target))
  return Promise.race([
    promise.then((value) => ({ value })),
    tick(30).then(() => 'pending' as const),
  ])
}

function cleanupDialogs() {
  modalStack.closeAll()
  document.querySelectorAll('[data-modalkit-portal]').forEach((el) => el.remove())
}

describe('1.1.1: animated is read when the modal opens/closes', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    modalStack.closeAll()
  })
  afterEach(() => {
    modalStack.closeAll()
    vi.useRealTimers()
  })

  it('setConfig({ animated: true }) after creation animates enter and exit', () => {
    const modal = createModal({ animated: false, animationDuration: 100 })
    modal.setConfig({ animated: true })

    modal.open()
    expect(modal.getAnimationState()).toBe('entering')
    expect(modal.isAnimating()).toBe(true)
    vi.advanceTimersByTime(100)
    expect(modal.getAnimationState()).toBe('entered')

    modal.close()
    expect(modal.getAnimationState()).toBe('exiting')
    expect(modal.isMounted()).toBe(true)
    vi.advanceTimersByTime(101)
    expect(modal.getState()).toMatchObject({ animationState: 'idle', mounted: false })
    modal.destroy()
  })

  it('setConfig({ animated: false }) after creation opens and closes instantly', () => {
    const modal = createModal({ animated: true, animationDuration: 100 })
    modal.setConfig({ animated: false })
    modal.open()
    expect(modal.getAnimationState()).toBe('entered')
    modal.close()
    expect(modal.getState()).toMatchObject({ animationState: 'idle', mounted: false })
    modal.destroy()
  })

  it('turning animation off mid-animation cancels the pending transition', () => {
    const modal = createModal({ animated: true, animationDuration: 100 })
    modal.open()
    expect(modal.getAnimationState()).toBe('entering')
    modal.setConfig({ animated: false })
    modal.close()
    vi.advanceTimersByTime(200)
    expect(modal.getState()).toMatchObject({ animationState: 'idle', mounted: false })

    modal.setConfig({ animated: true })
    modal.open()
    modal.close()
    expect(modal.getAnimationState()).toBe('exiting')
    // Re-opening without animation cancels the pending exit
    modal.setConfig({ animated: false })
    modal.open()
    vi.advanceTimersByTime(200)
    expect(modal.getState()).toMatchObject({ open: true, animationState: 'entered', mounted: true })
    modal.destroy()
  })

  it('reads animationDuration and animation callbacks set after creation', () => {
    const modal = createModal({ animated: true, animationDuration: 500 })
    const onAnimationEnd = vi.fn()
    modal.setConfig({ animationDuration: 50, onAnimationEnd })
    modal.open()
    vi.advanceTimersByTime(50)
    expect(modal.getAnimationState()).toBe('entered')
    expect(onAnimationEnd).toHaveBeenCalledWith('enter')
    modal.destroy()
  })
})

describe('1.1.1: getContentProps references custom title/description ids', () => {
  it('uses the ids passed to getTitleProps/getDescriptionProps', () => {
    const modal = createModal({ id: 'x' })
    expect(modal.getContentProps()['aria-labelledby']).toBe('x-title')
    modal.getTitleProps('my-title')
    modal.getDescriptionProps('my-desc')
    const props = modal.getContentProps()
    expect(props['aria-labelledby']).toBe('my-title')
    expect(props['aria-describedby']).toBe('my-desc')
    modal.destroy()
  })
})

describe('1.1.1: built-in dialogs', () => {
  beforeEach(() => {
    vi.useRealTimers()
    cleanupDialogs()
  })
  afterEach(cleanupDialogs)

  it('confirm({ closeOnOverlayClick: true }) resolves false on an overlay click', async () => {
    const result = await settleAfterOverlayClick(
      confirm({ message: 'x', closeOnOverlayClick: true }),
      '[data-modalkit-container]'
    )
    expect(result).toEqual({ value: false })
    expect(document.querySelector('[data-modalkit-content]')).toBeNull()
  })

  it('alert({ closeOnOverlayClick: true }) resolves on an overlay click', async () => {
    const result = await settleAfterOverlayClick(
      alert({ message: 'x', closeOnOverlayClick: true }),
      '[data-modalkit-overlay]'
    )
    expect(result).toEqual({ value: undefined })
  })

  it('prompt({ closeOnOverlayClick: true }) resolves null on an overlay click', async () => {
    const result = await settleAfterOverlayClick(
      prompt({ message: 'x', closeOnOverlayClick: true }),
      '[data-modalkit-container]'
    )
    expect(result).toEqual({ value: null })
  })

  it('overlay clicks do nothing by default and clicks inside the content never close', async () => {
    const promise = confirm({ message: 'x', closeOnOverlayClick: true })
    await tick()
    clickEl(last('[data-modalkit-content]'))
    await tick()
    expect(modalStack.count()).toBe(1)
    last<HTMLButtonElement>('[data-modalkit-content] button').click()
    await promise

    const result = await settleAfterOverlayClick(
      confirm({ message: 'x' }),
      '[data-modalkit-container]'
    )
    expect(result).toBe('pending')
    last<HTMLButtonElement>('[data-modalkit-content] button').click()
  })

  it('aria-labelledby/-describedby point at the rendered title/message and are omitted otherwise', async () => {
    const exists = (id: string | null) => !!id && !!document.getElementById(id)

    let promise: Promise<unknown> = confirm({ message: 'no title' })
    await tick()
    let content = last('[data-modalkit-content]')
    expect(content.hasAttribute('aria-labelledby')).toBe(false)
    expect(exists(content.getAttribute('aria-describedby'))).toBe(true)
    last<HTMLButtonElement>('[data-modalkit-content] button').click()
    await promise

    promise = alert({ title: 'T', message: 'm' })
    await tick()
    content = last('[data-modalkit-content]')
    expect(document.getElementById(content.getAttribute('aria-labelledby')!)?.textContent).toBe('T')
    expect(document.getElementById(content.getAttribute('aria-describedby')!)?.textContent).toBe(
      'm'
    )
    last<HTMLButtonElement>('[data-modalkit-content] button').click()
    await promise

    promise = prompt({ title: 'Name' })
    await tick()
    content = last('[data-modalkit-content]')
    expect(exists(content.getAttribute('aria-labelledby'))).toBe(true)
    expect(content.hasAttribute('aria-describedby')).toBe(false)
    last<HTMLButtonElement>('[data-modalkit-content] button').click()
    await promise
  })

  it('set explicit text colours (readable on dark pages)', async () => {
    const promise = prompt({ message: 'm' })
    await tick()
    const content = last('[data-modalkit-content]')
    const input = content.querySelector('input')!
    expect(content.style.color).not.toBe('')
    expect(input.style.color).not.toBe('')
    expect(input.style.backgroundColor).not.toBe('')
    last<HTMLButtonElement>('[data-modalkit-content] button').click()
    await promise
  })
})
