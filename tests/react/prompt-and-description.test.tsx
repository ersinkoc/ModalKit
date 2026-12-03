/**
 * aria-describedby of headless content and PromptDialog validation errors
 * (React adapter)
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, act, fireEvent, cleanup } from '@testing-library/react'
import { PromptDialog, useModal } from '../../src/adapters/react'
import { modalStack } from '../../src/core/stack'
import { resetScrollLock } from '../../src/features/scroll-lock'

beforeEach(() => {
  vi.useRealTimers()
  modalStack.closeAll()
  resetScrollLock()
})
afterEach(() => {
  cleanup()
  modalStack.closeAll()
  resetScrollLock()
})

describe('useModal content aria-describedby', () => {
  function Dialog({ withDescription }: { withDescription: boolean }) {
    const modal = useModal({ defaultOpen: true, animated: false, id: 'hook' })
    return (
      <div data-testid="content" {...modal.getContentProps()}>
        {withDescription && <p {...modal.getDescriptionProps()}>Details</p>}
      </div>
    )
  }

  it('references the description rendered inside the content', () => {
    const { getByTestId } = render(<Dialog withDescription />)
    expect(getByTestId('content').getAttribute('aria-describedby')).toBe('hook-description')
  })

  it('is omitted when no description is rendered', () => {
    const { getByTestId } = render(<Dialog withDescription={false} />)
    expect(getByTestId('content').hasAttribute('aria-describedby')).toBe(false)
  })
})

describe('PromptDialog validation errors', () => {
  it('shows the message of a validator that throws, linked to the input', async () => {
    const onConfirm = vi.fn()
    render(
      <PromptDialog
        open
        onOpenChange={() => undefined}
        onConfirm={onConfirm}
        validate={() => {
          throw new Error('Name is taken')
        }}
      />
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })

    fireEvent.click(
      Array.from(document.querySelectorAll('button')).find((b) => b.textContent === 'OK')!
    )
    const input = document.querySelector('input')!
    expect(onConfirm).not.toHaveBeenCalled()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Name is taken'
    )

    fireEvent.change(input, { target: { value: 'x' } })
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(input.hasAttribute('aria-describedby')).toBe(false)
  })

  it('shows a generic message when the validator throws a non-Error', async () => {
    render(
      <PromptDialog
        open
        onOpenChange={() => undefined}
        onConfirm={() => undefined}
        validate={() => {
          // eslint-disable-next-line @typescript-eslint/only-throw-error
          throw 'nope'
        }}
      />
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
    fireEvent.click(
      Array.from(document.querySelectorAll('button')).find((b) => b.textContent === 'OK')!
    )
    const input = document.querySelector('input')!
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Invalid input'
    )
  })
  it('does not confirm on the Enter that commits an IME composition', async () => {
    const onConfirm = vi.fn()
    render(<PromptDialog open onOpenChange={() => undefined} onConfirm={onConfirm} />)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
    const input = document.querySelector('input')!
    fireEvent.change(input, { target: { value: 'にほ' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onConfirm).toHaveBeenCalledWith('にほ')
  })
})
