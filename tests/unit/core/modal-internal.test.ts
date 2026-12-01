import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createModal } from '../../../src/core/modal'
import { modalStack } from '../../../src/core/stack'
import { resetScrollLock } from '../../../src/features/scroll-lock'
import type { ModalInternal } from '../../../src/types'

describe('modal internal API', () => {
  beforeEach(() => {
    modalStack.closeAll()
    resetScrollLock()
  })

  afterEach(() => {
    modalStack.closeAll()
    resetScrollLock()
  })

  it('exposes the generated title and description ids', () => {
    const modal = createModal() as ModalInternal
    expect(modal._getTitleId()).toBe(modal.getTitleProps().id)
    expect(modal._getDescriptionId()).toBe(modal.getDescriptionProps().id)
    expect(modal._getTitleId()).not.toBe(modal._getDescriptionId())
    // Custom ids passed to the prop getters do not replace the generated ones
    modal.getTitleProps('custom-title')
    expect(modal._getTitleId()).not.toBe('custom-title')
    modal.destroy()
  })

  it('tracks the content element set through the content ref', () => {
    const modal = createModal() as ModalInternal
    expect(modal._getContentElement()).toBeNull()

    const el = document.createElement('div')
    const { ref } = modal.getContentProps()
    ref(el)
    expect(modal._getContentElement()).toBe(el)
    ref(null)
    expect(modal._getContentElement()).toBeNull()
    modal.destroy()
  })
})
