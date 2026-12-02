/**
 * README examples, verbatim. Every ```typescript / ```tsx block of README.md is
 * either reproduced below between `README` markers (imports omitted: they are
 * hoisted to the top of this file and checked against the package entries) and
 * run in happy-dom, or is an API listing whose names are checked. Names a block
 * uses without defining (`deleteItem`) are declared just before it.
 *
 * The drift guard at the bottom fails when a README block changes without this
 * file being updated.
 */
/* eslint-disable @typescript-eslint/no-misused-promises -- the README passes an async handler to onClick, as React apps commonly do */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as React from 'react'
import { useState } from 'react'
import { render, act, fireEvent, cleanup, screen } from '@testing-library/react'
import * as core from '../../src/index'
import * as reactEntry from '../../src/adapters/react'
import { createModal, confirm, alert, prompt, modalStack } from '../../src/index'
import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  ModalClose,
  useConfirm,
} from '../../src/adapters/react'
import type { ModalState } from '../../src/types'
import { resetScrollLock } from '../../src/features/scroll-lock'

// vitest runs from the package root
const readmePath = resolve(process.cwd(), 'README.md')
const thisFile = resolve(process.cwd(), 'tests/readme/readme-examples.test.tsx')

/** Let a dialog render, then click the button with this text. */
async function click(text: string): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 10))
  })
  const buttons = screen.getAllByText(text, { selector: 'button' })
  fireEvent.click(buttons[buttons.length - 1]!)
}

function captureLogs(): unknown[][] {
  const logs: unknown[][] = []
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args)
  })
  return logs
}

beforeEach(() => {
  vi.useRealTimers()
  modalStack.closeAll()
  resetScrollLock()
})

afterEach(() => {
  cleanup()
  modalStack.closeAll()
  document.querySelectorAll('[data-modalkit-portal]').forEach((el) => el.remove())
  vi.restoreAllMocks()
})

describe('README examples', () => {
  it('Basic Usage', () => {
    const logs = captureLogs()
    // README:begin
    // Create a modal
    const modal = createModal({
      closeOnEscape: true,
      closeOnOverlayClick: true,
      trapFocus: true,
      preventScroll: true,
    })

    // Open/close
    modal.open()
    modal.close()
    modal.toggle()

    // Subscribe to state changes
    modal.subscribe((state) => {
      console.log('Modal state:', state)
    })
    // README:end
    expect(modal.isOpen()).toBe(true) // toggle() reopened it
    expect(modalStack.count()).toBe(1)
    modal.close()
    expect(logs[0]?.[0]).toBe('Modal state:')
    expect((logs.at(-1)?.[1] as ModalState).open).toBe(false)
    modal.destroy()
    // confirm, alert and prompt are imported by the README block too
    expect([confirm, alert, prompt].every((fn) => typeof fn === 'function')).toBe(true)
  })

  it('Confirm Dialog', async () => {
    const deleteItem = vi.fn()
    // README:begin
    async function handleDelete() {
      const confirmed = await confirm({
        title: 'Delete Item',
        message: 'Are you sure you want to delete this item?',
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
      })

      if (confirmed) {
        deleteItem()
      }
    }
    // README:end
    const cancelled = handleDelete()
    await click('Cancel')
    await cancelled
    expect(deleteItem).not.toHaveBeenCalled()

    const done = handleDelete()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    const dialog = document.querySelector('[data-modalkit-content]')!
    expect(dialog.getAttribute('role')).toBe('alertdialog')
    expect(dialog.textContent).toContain('Delete Item')
    expect(dialog.textContent).toContain('Are you sure you want to delete this item?')
    await click('Delete')
    await done
    expect(deleteItem).toHaveBeenCalledTimes(1)
  })

  it('Alert Dialog', async () => {
    const shown = (async () => {
      // README:begin
      await alert({
        title: 'Success',
        message: 'Your changes have been saved.',
        variant: 'success',
      })
      // README:end
      return 'closed'
    })()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    expect(document.querySelector('[data-modalkit-content]')?.textContent).toContain(
      'Your changes have been saved.'
    )
    await click('OK')
    await expect(shown).resolves.toBe('closed')
  })

  it('Prompt Dialog', async () => {
    const logs = captureLogs()
    const shown = (async () => {
      // README:begin
      const name = await prompt({
        title: 'Enter Name',
        message: 'What is your name?',
        placeholder: 'John Doe',
        validate: (value) => {
          if (value.length < 2) return 'Name too short'
          return true
        },
      })

      if (name) {
        console.log('Hello,', name)
      }
      // README:end
    })()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    const input = document.querySelector('input')!
    expect(input.placeholder).toBe('John Doe')

    fireEvent.input(input, { target: { value: 'J' } })
    await click('OK')
    expect(document.querySelector('[data-modalkit-content]')?.textContent).toContain(
      'Name too short'
    )
    expect(logs).toEqual([])

    fireEvent.input(input, { target: { value: 'Jane' } })
    await click('OK')
    await shown
    expect(logs).toEqual([['Hello,', 'Jane']])
  })

  it('React Integration', async () => {
    const deleteItem = vi.fn()
    // README:begin
    // Using Components
    function MyModal() {
      const [open, setOpen] = useState(false)

      return (
        <Modal open={open} onOpenChange={setOpen}>
          {/* asChild: the trigger props go onto your <button> (without it,
              ModalTrigger renders its own <button> around the children) */}
          <ModalTrigger asChild>
            <button>Open Modal</button>
          </ModalTrigger>
          <ModalPortal>
            <ModalOverlay>
              <ModalContainer>
                <ModalContent>
                  <ModalHeader>
                    <ModalTitle>Modal Title</ModalTitle>
                    <ModalClose />
                  </ModalHeader>
                  <ModalBody>
                    <p>Modal content goes here...</p>
                  </ModalBody>
                  <ModalFooter>
                    <button onClick={() => setOpen(false)}>Close</button>
                  </ModalFooter>
                </ModalContent>
              </ModalContainer>
            </ModalOverlay>
          </ModalPortal>
        </Modal>
      )
    }

    // Using Hooks
    function DeleteButton() {
      const confirm = useConfirm()

      const handleDelete = async () => {
        const confirmed = await confirm({
          title: 'Delete',
          message: 'Are you sure?',
          variant: 'danger',
        })

        if (confirmed) {
          deleteItem()
        }
      }

      return <button onClick={handleDelete}>Delete</button>
    }
    // README:end
    const view = render(<MyModal />)
    expect(screen.queryByText('Modal content goes here...')).toBeNull()
    const trigger = screen.getByText('Open Modal')
    expect(trigger.parentElement?.tagName).not.toBe('BUTTON') // asChild: no wrapper button
    fireEvent.click(trigger)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    const content = screen.getByRole('dialog')
    expect(content).toHaveTextContent('Modal content goes here...')
    const title = screen.getByText('Modal Title')
    expect(content.getAttribute('aria-labelledby')).toBe(title.id)
    fireEvent.click(screen.getByText('Close', { selector: 'button' }))
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    expect(screen.queryByText('Modal content goes here...')).toBeNull()
    view.unmount()

    render(<DeleteButton />)
    fireEvent.click(screen.getByText('Delete'))
    await click('Confirm')
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    expect(deleteItem).toHaveBeenCalledTimes(1)
  })

  it('createModal(config?)', () => {
    const logs = captureLogs()
    // README:begin
    const modal = createModal({
      // Initial state
      defaultOpen: false,

      // Close behavior
      closeOnOverlayClick: true,
      closeOnEscape: true,

      // Focus behavior
      trapFocus: true,
      autoFocus: true,
      restoreFocus: true,

      // Scroll behavior
      preventScroll: true,

      // Stacking
      stackable: true,           // false: opening this modal closes all others
      closeOnStackedOpen: false, // true: close this modal when another opens on top

      // Animation
      animated: false,
      animationDuration: 200,

      // Callbacks
      onOpen: () => {},
      onClose: () => {},
      onOpenChange: (open) => console.log('open:', open),

      // Accessibility
      role: 'dialog',
      ariaLabel: 'Modal dialog',
    })
    // README:end
    expect(modal.isOpen()).toBe(false)
    modal.open()
    expect(modal.getContentProps()).toMatchObject({ role: 'dialog', 'aria-label': 'Modal dialog' })
    modal.close()
    expect(logs).toEqual([
      ['open:', true],
      ['open:', false],
    ])
    modal.destroy()
  })

  it('Modal Stack', () => {
    const logs = captureLogs()
    const first = createModal()
    const second = createModal()
    first.open()
    second.open()
    // README:begin
    modalStack.count()       // Number of open modals
    modalStack.isEmpty()     // Check if empty
    modalStack.getAll()      // Get all modals
    modalStack.getTopMost()  // Get top-most modal
    modalStack.closeAll()    // Close all modals
    modalStack.closeTopMost() // Close top-most only

    // Events
    modalStack.on('push', (modal) => console.log('pushed', modal.getStackOrder()))
    modalStack.on('pop', (modal) => console.log('popped', modal.isOpen()))
    modalStack.on('change', (modals) => console.log(modals.length, 'open'))
    // README:end
    expect(first.isOpen()).toBe(false)
    expect(second.isOpen()).toBe(false)
    expect(modalStack.isEmpty()).toBe(true)
    expect(logs).toEqual([]) // listeners added after the stack was emptied

    first.open()
    second.open()
    second.close()
    expect(logs).toEqual([
      ['pushed', 1],
      [1, 'open'],
      ['pushed', 2],
      [2, 'open'],
      ['popped', false],
      [1, 'open'],
    ])
    first.close()
    first.destroy()
    second.destroy()
  })
})

describe('README API listings', () => {
  const readme = readFileSync(readmePath, 'utf8')
  const listing = (marker: string) => {
    const start = readme.indexOf(marker)
    expect(start, marker).toBeGreaterThan(-1)
    return readme.slice(start, readme.indexOf('```\n', readme.indexOf('```typescript', start) + 3))
  }
  const methods = (text: string) =>
    [...text.matchAll(/^modal\.(\w+)\(/gm)].map((m) => m[1] as string)

  it('Modal Instance Methods exist on a modal', () => {
    const modal = createModal()
    const names = methods(listing('### Modal Instance Methods'))
    expect(names).toHaveLength(12)
    for (const name of names) {
      expect(typeof (modal as unknown as Record<string, unknown>)[name], name).toBe('function')
    }
    modal.destroy()
  })

  it('Props Getters exist and return objects', () => {
    const modal = createModal()
    const names = methods(listing('### Props Getters'))
    expect(names).toHaveLength(8)
    for (const name of names) {
      const getter = (modal as unknown as Record<string, () => unknown>)[name]
      expect(typeof getter?.(), name).toBe('object')
    }
    modal.destroy()
  })
})

/** README import specifier -> the source module the test aliases it to. */
const entries: Record<string, Record<string, unknown>> = {
  react: React,
  '@oxog/modalkit': core,
  '@oxog/modalkit/react': reactEntry,
}

function readmeBlocks(): string[] {
  const readme = readFileSync(readmePath, 'utf8')
  return [...readme.matchAll(/```(?:ts|typescript|js|javascript|tsx|jsx)\n([\s\S]*?)```/g)].map(
    (m) => m[1] as string
  )
}

describe('README imports', () => {
  it('every name a README block imports is exported by that entry', () => {
    let checked = 0
    for (const block of readmeBlocks()) {
      for (const m of block.matchAll(/^import \{([^}]*)\} from '([^']+)'$/gm)) {
        const entry = entries[m[2] as string]
        expect(entry, m[2]).toBeDefined()
        for (const name of (m[1] as string).split(',').map((n) => n.trim()).filter(Boolean)) {
          expect(entry?.[name], `${name} from ${m[2]}`).toBeDefined()
          checked++
        }
      }
    }
    expect(checked).toBe(24)
  })

  it('a block with imports imports every package export and hook it uses', () => {
    const exported = new Set([...Object.keys(core), ...Object.keys(reactEntry)])
    for (const block of readmeBlocks()) {
      if (!block.startsWith('import ')) continue
      const imported = new Set(
        [...block.matchAll(/^import \{([^}]*)\} from '[^']+'$/gm)].flatMap((m) =>
          (m[1] as string).split(',').map((n) => n.trim())
        )
      )
      const defined = new Set([...block.matchAll(/function (\w+)|const (\w+) =/g)].map((m) => m[1] ?? m[2]))
      const used = [
        ...block.matchAll(/(?<![.\w])(\w+)\(/g),
        ...block.matchAll(/<([A-Z]\w*)/g),
      ].map((m) => m[1] as string)
      for (const name of used) {
        if ((exported.has(name) || /^use[A-Z]/.test(name)) && !defined.has(name)) {
          expect(imported.has(name), `${name} is used but not imported:\n${block}`).toBe(true)
        }
      }
    }
  })
})

describe('README drift guard', () => {
  it('every runnable README example is reproduced verbatim in this file', () => {
    const source = readFileSync(thisFile, 'utf8')
    const normalize = (code: string) => code.replace(/\s+/g, ' ').trim()
    const reproduced = [...source.matchAll(/\/\/ README:begin\n([\s\S]*?)\/\/ README:end/g)].map(
      (m) => normalize(m[1] as string)
    )
    const blocks = readmeBlocks()
    let checked = 0
    for (const block of blocks) {
      if (block.startsWith('modal.open()') || block.startsWith('modal.getPortalProps()')) {
        continue // API listings, checked above
      }
      // imports (single- and multi-line) are hoisted to the top of this file
      const code = normalize(block.replace(/^import [\s\S]*?from '[^']+'\n/gm, ''))
      expect(reproduced, code.slice(0, 60)).toContain(code)
      checked++
    }
    expect(blocks).toHaveLength(9)
    expect(checked).toBe(7)
    expect(reproduced).toHaveLength(7)
  })
})
