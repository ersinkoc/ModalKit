import CodeBlock from '../../components/CodeBlock'

const stackingExampleCode = `import { createModal, modalStack } from '@oxog/modalkit'

// Create multiple modals
const modal1 = createModal({ id: 'modal-1' })
const modal2 = createModal({ id: 'modal-2' })
const modal3 = createModal({ id: 'modal-3' })

// Open modals in sequence
modal1.open()
modal2.open()
modal3.open()

console.log(modalStack.count())                  // 3
console.log(modalStack.getTopMost() === modal3)  // true
console.log(modal1.getStackOrder())              // 1
console.log(modal3.isTopMost())                  // true

// Close the top modal
modal3.close()

// Now modal2 is on top
console.log(modalStack.getTopMost() === modal2)  // true`

const zIndexCode = `import { createModal } from '@oxog/modalkit'

const modal1 = createModal()
const modal2 = createModal()

modal1.open()
modal2.open()

// z-index = 1000 + (stackOrder - 1) * 10 for the overlay,
// +1 for the container. The base and step are fixed.
console.log(modal1.getOverlayProps().style.zIndex)   // 1000
console.log(modal2.getOverlayProps().style.zIndex)   // 1010
console.log(modal2.getContainerProps().style.zIndex) // 1011`

const escapeHandlingCode = `import { createModal } from '@oxog/modalkit'

// Escape is handled by the content element's keydown handler
// (getContentProps().onKeyDown) and only acts for the top-most modal
const modal1 = createModal({ closeOnEscape: true })
const modal2 = createModal({ closeOnEscape: true })

modal1.open()
modal2.open()

// Pressing Escape closes modal2 first
// Then pressing Escape again closes modal1`

const reactStackingCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalClose,
} from '@oxog/modalkit/react'

// Render a Modal from inside another modal's content to stack it
function NestedModal({ level }: { level: number }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)}>Open level {level}</button>

      <Modal open={open} onOpenChange={setOpen}>
        <ModalPortal>
          <ModalOverlay className="fixed inset-0 bg-black/40" />
          <ModalContainer>
            <ModalContent className="modal-content">
              <ModalTitle>Modal level {level}</ModalTitle>
              {level < 3 && <NestedModal level={level + 1} />}
              <ModalClose>Close</ModalClose>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}

function StackedModals() {
  return <NestedModal level={1} />
}`

const closeAllModalsCode = `import { modalStack } from '@oxog/modalkit'

// Close only the topmost modal
modalStack.closeTopMost()

// Close all open modals (top to bottom)
modalStack.closeAll()

// Inspect the stack
const hasOpenModals = !modalStack.isEmpty()
const open = modalStack.getAll()      // bottom to top
const second = modalStack.getByOrder(2)

// Listen for changes
const off = modalStack.on('change', (modals) => {
  console.log('open modals:', modals.length)
})
off()`

const overlayBehaviorCode = `import { createModal } from '@oxog/modalkit'

// Clicking a modal's overlay/container closes only that modal
const modal = createModal({
  closeOnOverlayClick: true,
  onOverlayClick: (event) => {
    // call event.preventDefault() to keep the modal open
  },
})`

const stackOptionsCode = `import { createModal } from '@oxog/modalkit'

// Opening this modal closes every other open modal
const exclusive = createModal({ stackable: false })

// This modal closes itself when another modal opens on top of it
const transient = createModal({ closeOnStackedOpen: true })`

const focusStackCode = `import { createModal } from '@oxog/modalkit'

// Only the top-most modal's focus trap is active.
// When it closes, the trap below resumes and focus returns
// to the element that opened the top modal.

const modal1 = createModal({ trapFocus: true })
const modal2 = createModal({ trapFocus: true })

modal1.open() // Focus trapped in modal1
modal2.open() // Focus trapped in modal2 (modal1's trap suspended)

modal2.close() // Focus returns to modal2's opener (inside modal1)
modal1.close() // Focus returns to modal1's opener`

export default function Stacking() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>Modal Stacking</h1>
        <p>
          ModalKit automatically manages stacked modals, handling z-index,
          focus, and keyboard events correctly. This is useful for workflows
          that require multiple levels of modal dialogs.
        </p>

        <h2>How Stacking Works</h2>
        <p>
          When multiple modals are open, ModalKit maintains a stack
          (<code>modalStack</code>) to track their order. Each new modal is
          added to the top of the stack with a higher z-index.
        </p>
        <CodeBlock code={stackingExampleCode} language="typescript" filename="stacking.ts" />

        <h2>Z-Index Management</h2>
        <p>
          Z-index values are assigned from the stack position and returned in
          the <code>style</code> of <code>getOverlayProps()</code> and{' '}
          <code>getContainerProps()</code>:
        </p>
        <CodeBlock code={zIndexCode} language="typescript" />

        <h2>Escape Key Handling</h2>
        <p>
          When Escape is pressed inside a modal, only the topmost modal closes.
          The key is handled on the content element, so focus must be inside
          the modal (the focus trap ensures this by default):
        </p>
        <CodeBlock code={escapeHandlingCode} language="typescript" />

        <h2>React Stacked Modals</h2>
        <p>
          In React, render a <code>Modal</code> from inside another modal's
          content to create a stack:
        </p>
        <CodeBlock code={reactStackingCode} language="tsx" filename="StackedModals.tsx" />

        <h2>Stack Utilities</h2>
        <p>
          ModalKit provides utilities for managing the entire stack:
        </p>
        <CodeBlock code={closeAllModalsCode} language="typescript" />

        <h2>Overlay Behavior</h2>
        <p>
          Each modal's overlay only affects its own modal. Clicking an overlay
          closes only that specific modal:
        </p>
        <CodeBlock code={overlayBehaviorCode} language="typescript" />

        <h2>Stacking Options</h2>
        <p>
          Use <code>stackable</code> and <code>closeOnStackedOpen</code> to
          control whether modals may stack:
        </p>
        <CodeBlock code={stackOptionsCode} language="typescript" />

        <h2>Focus Management in Stack</h2>
        <p>
          Each modal remembers its own opener. When a modal closes, focus
          returns to the element that opened it:
        </p>
        <CodeBlock code={focusStackCode} language="typescript" />

        <h2>Best Practices</h2>
        <ul>
          <li>
            Avoid deeply nested modals (more than 2-3 levels) for better UX
          </li>
          <li>
            Consider using a single modal with multiple steps instead of stacking
          </li>
          <li>
            Ensure each modal has a clear way to close (close button, cancel)
          </li>
          <li>
            Use consistent styling so users understand the modal hierarchy
          </li>
          <li>
            Test keyboard navigation through the entire stack
          </li>
        </ul>

        <h2>Common Use Cases</h2>
        <ul>
          <li>
            <strong>Confirmation in forms:</strong> A form modal that opens a
            confirmation dialog before submitting
          </li>
          <li>
            <strong>Image galleries:</strong> A gallery modal that opens an
            image detail modal
          </li>
          <li>
            <strong>Multi-step wizards:</strong> Each step in its own modal
            (though a single modal with steps may be better)
          </li>
          <li>
            <strong>Error handling:</strong> Showing an error dialog on top
            of a form modal
          </li>
        </ul>
      </div>
    </div>
  )
}
