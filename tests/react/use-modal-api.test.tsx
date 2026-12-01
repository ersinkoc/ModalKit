import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import { useModal } from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { resetScrollLock } from '../../src/features/scroll-lock'

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

describe('useModal imperative API', () => {
  beforeEach(() => {
    vi.useRealTimers()
    modalStack.closeAll()
    resetScrollLock()
  })

  afterEach(async () => {
    cleanup()
    await flush()
    modalStack.closeAll()
    resetScrollLock()
  })

  it('opens, moves focus to the first/last focusable and wires description ids', async () => {
    let api: ReturnType<typeof useModal> | null = null
    function Hook() {
      api = useModal()
      return (
        <div {...api.getContentProps()}>
          <p {...api.getDescriptionProps()}>Description</p>
          <button>first</button>
          <button>last</button>
        </div>
      )
    }
    const { getByText } = render(<Hook />)
    await flush()
    expect(api!.isOpen).toBe(false)

    act(() => api!.open())
    await flush()
    expect(api!.isOpen).toBe(true)

    act(() => api!.focusLast())
    expect(document.activeElement).toBe(getByText('last'))
    act(() => api!.focusFirst())
    expect(document.activeElement).toBe(getByText('first'))

    const description = getByText('Description')
    expect(description.id).toBeTruthy()
    expect(description.getAttribute('data-modalkit-description')).toBe('')
    expect(description.parentElement!.getAttribute('aria-describedby')).toBe(description.id)

    const custom = api!.getDescriptionProps('custom-desc')
    expect(custom.id).toBe('custom-desc')
  })
})
