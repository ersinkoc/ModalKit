import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import { Modal, ModalProvider, useModalContext } from '../../src/adapters/react'
import type { ModalContextValue } from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { resetScrollLock } from '../../src/features/scroll-lock'

const failure = new Error('onClose failed')
const thrower = (): void => {
  throw failure
}

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe('React: errors from user callbacks', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    resetScrollLock()
  })

  it('an onClose that throws while <Modal> unmounts is reported, not an unhandled rejection', async () => {
    vi.useRealTimers()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const view = render(
      <Modal defaultOpen animated={false} onClose={thrower}>
        <div />
      </Modal>
    )
    await act(async () => {
      view.unmount()
    })
    await flush()

    expect(errorSpy).toHaveBeenCalledWith('[ModalKit] Error in a modal callback:', failure)
    expect(modalStack.count()).toBe(0)
  })

  it('ModalProvider forgets a closed modal whose onClose throws', () => {
    let context!: ModalContextValue
    function Grab(): null {
      context = useModalContext()
      return null
    }
    render(
      <ModalProvider>
        <Grab />
      </ModalProvider>
    )

    let id = ''
    act(() => {
      id = context.openModal({ content: 'x', animated: false, onClose: thrower })
      context.openModal({ content: 'y', animated: false })
    })
    act(() => {
      expect(() => context.closeAll()).toThrow(failure)
    })

    expect(context.modals.has(id)).toBe(false)
    expect(context.modals.size).toBe(0)
    expect(modalStack.count()).toBe(0)
  })
})
