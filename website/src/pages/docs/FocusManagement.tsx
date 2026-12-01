import CodeBlock from '../../components/CodeBlock'

const focusTrapCode = `import { createModal } from '@oxog/modalkit'

// Enable focus trap (enabled by default)
const modal = createModal({
  trapFocus: true,
})

// When the modal opens (once its content element is registered
// through getContentProps().ref):
// 1. Focus moves to initialFocusRef or the first tab stop in the modal
// 2. Tab/Shift+Tab wrap around inside the modal
// 3. Focus that lands outside the modal is moved back inside

// When the modal closes:
// Focus returns to the element that was focused when it opened`

const initialFocusCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({
  trapFocus: true,
  // An element, or a function that returns one when the modal opens
  initialFocusRef: () => document.getElementById('email-input'),
})

// Focus moves to #email-input when the modal opens`

const returnFocusCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({
  restoreFocus: true, // Default: true
})

// The element focused at open() time is remembered
const triggerButton = document.getElementById('trigger')!
triggerButton.addEventListener('click', () => modal.open())

// When the modal closes, focus returns to triggerButton

// You can also send focus somewhere else on close
const modal2 = createModal({
  finalFocusRef: () => document.getElementById('custom-element'),
})

// Or leave focus alone
const modal3 = createModal({ restoreFocus: false })`

const focusableElementsCode = `// ModalKit treats these as tab stops:
// - a[href], area[href]
// - button, input (not type="hidden"), select, textarea that are not disabled
// - iframe, embed, object, audio[controls], video[controls]
// - the first <summary> of a <details>
// - [contenteditable] (except contenteditable="false")
// - any element with tabindex >= 0

// Elements are skipped if they:
// - have a negative tabindex
// - are disabled, directly or through a disabled <fieldset>
// - are inside an inert or hidden subtree
// - are not rendered (display: none, visibility: hidden, no layout box)`

const reactFocusCode = `import { useRef } from 'react'
import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalClose,
} from '@oxog/modalkit/react'

function FocusExample() {
  const emailRef = useRef<HTMLInputElement>(null)

  return (
    <Modal
      trapFocus
      initialFocusRef={() => emailRef.current}
      restoreFocus
    >
      <ModalTrigger asChild>
        <button>Open Form</button>
      </ModalTrigger>
      <ModalPortal>
        <ModalOverlay />
        <ModalContainer>
          <ModalContent>
            <ModalTitle>User Details</ModalTitle>
            <form>
              <label htmlFor="name-input">Name:</label>
              <input id="name-input" type="text" />
              <label htmlFor="email-input">Email:</label>
              <input id="email-input" type="email" ref={emailRef} />
              <ModalClose asChild>
                <button type="button">Cancel</button>
              </ModalClose>
              <button type="submit">Submit</button>
            </form>
          </ModalContent>
        </ModalContainer>
      </ModalPortal>
    </Modal>
  )
}`

const customFocusTrapCode = `import { createFocusTrap } from '@oxog/modalkit'

// Create a focus trap manually
const container = document.getElementById('panel')!
const focusTrap = createFocusTrap({
  container,
  initialFocus: () => container.querySelector('input'),
  escapeDeactivates: true,        // default: true
  clickOutsideDeactivates: false, // default: false
  allowOutsideClick: false,       // default: false (outside clicks are blocked)
  returnFocusOnDeactivate: true,  // default: true
  onDeactivate: () => console.log('trap released'),
})

// Activate the trap
focusTrap.activate()

// Temporarily stop trapping
focusTrap.pause()
focusTrap.unpause()

// Later, deactivate (focus returns to where it was)
focusTrap.deactivate()`

const autoFocusCode = `import { createModal } from '@oxog/modalkit'

// Auto-focus initialFocusRef or the first focusable element
const modal = createModal({
  trapFocus: true,
  autoFocus: true, // Default: true
})

// Keep the trap, but focus the dialog element itself instead of a control
const modal2 = createModal({
  trapFocus: true,
  autoFocus: false,
})`

const accessibilityCode = `// ModalKit automatically:
// 1. Moves focus into the modal on open
// 2. Traps focus within the modal
// 3. Returns focus on close
// 4. Supports Tab and Shift+Tab navigation

// For screen readers, give the modal a title and description.
// getContentProps() wires aria-labelledby / aria-describedby to the
// ids returned by getTitleProps() / getDescriptionProps():
function DialogMarkup() {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby="modal-desc"
    >
      <h2 id="modal-title">Modal Title</h2>
      <p id="modal-desc">Modal description</p>
      {/* focusable content */}
    </div>
  )
}`

export default function FocusManagement() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>Focus Management</h1>
        <p>
          Proper focus management is essential for accessibility. ModalKit
          provides built-in focus trapping, initial focus, and return focus
          functionality to ensure keyboard users can navigate modals effectively.
        </p>

        <h2>Focus Trap</h2>
        <p>
          When a modal opens with focus trapping enabled, keyboard focus is
          contained within the modal. This prevents users from accidentally
          tabbing to content behind the modal.
        </p>
        <CodeBlock code={focusTrapCode} language="typescript" filename="focus-trap.ts" />

        <h2>Initial Focus</h2>
        <p>
          Control which element receives focus when the modal opens with{' '}
          <code>initialFocusRef</code>:
        </p>
        <CodeBlock code={initialFocusCode} language="typescript" />

        <h2>Return Focus</h2>
        <p>
          When the modal closes, focus returns to the element that was focused
          when it opened (<code>restoreFocus</code>), or to{' '}
          <code>finalFocusRef</code>:
        </p>
        <CodeBlock code={returnFocusCode} language="typescript" />

        <h2>Focusable Elements</h2>
        <p>
          ModalKit automatically identifies focusable elements within the modal:
        </p>
        <CodeBlock code={focusableElementsCode} language="typescript" />

        <h2>React Example</h2>
        <p>
          Here's a complete React example with focus management:
        </p>
        <CodeBlock code={reactFocusCode} language="tsx" filename="FocusExample.tsx" />

        <h2>Custom Focus Trap</h2>
        <p>
          For advanced use cases, you can use the focus trap utility directly:
        </p>
        <CodeBlock code={customFocusTrapCode} language="typescript" />

        <h2>Auto Focus</h2>
        <p>
          Control whether a control inside the modal receives focus
          automatically. With <code>autoFocus: false</code> the trap stays
          active and focus moves to the dialog element itself:
        </p>
        <CodeBlock code={autoFocusCode} language="typescript" />

        <h2>Accessibility Considerations</h2>
        <p>
          Focus management works together with ARIA attributes for full
          accessibility:
        </p>
        <CodeBlock code={accessibilityCode} language="tsx" />

        <h2>Best Practices</h2>
        <ul>
          <li>
            <strong>Always enable focus trap</strong> for modal dialogs to
            prevent users from getting lost
          </li>
          <li>
            <strong>Set initial focus</strong> to the most relevant element
            (usually the first interactive element or the primary action)
          </li>
          <li>
            <strong>Ensure return focus</strong> so users know where they were
            before opening the modal
          </li>
          <li>
            <strong>Include a close button</strong> that's easily focusable
          </li>
          <li>
            <strong>Test with keyboard only</strong> to verify the focus flow
          </li>
          <li>
            <strong>Use visible focus indicators</strong> so users can see
            which element is focused
          </li>
        </ul>

        <h2>Common Issues</h2>
        <ul>
          <li>
            <strong>No focusable elements:</strong> Ensure your modal has at
            least one focusable element (button, input, or link)
          </li>
          <li>
            <strong>Focus escaping:</strong> Check that all interactive elements
            inside the modal are properly marked up
          </li>
          <li>
            <strong>Focus not returning:</strong> Make sure the trigger element
            exists and is focusable when the modal closes
          </li>
        </ul>
      </div>
    </div>
  )
}
