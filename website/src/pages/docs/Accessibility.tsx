import CodeBlock from '../../components/CodeBlock'

const ariaExampleCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({
  id: 'settings',
  role: 'dialog', // or 'alertdialog' for alerts
})

const { ref, onKeyDown, ...attributes } = modal.getContentProps()
console.log(attributes)
// {
//   role: 'dialog',
//   'aria-modal': true,
//   'data-modalkit-content': '',
//   'data-state': 'idle',
//   tabIndex: -1,
//   'aria-labelledby': 'settings-title',       // = getTitleProps().id
//   'aria-describedby': 'settings-description' // = getDescriptionProps().id
// }

// Override with your own ids or a label:
const labelled = createModal({ ariaLabelledBy: 'my-heading', ariaDescribedBy: 'my-text' })
const named = createModal({ ariaLabel: 'Settings' }) // replaces aria-labelledby`

const accessibleMarkupCode = `<!-- Accessible modal structure -->
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  aria-describedby="modal-desc"
  tabindex="-1"
>
  <h2 id="modal-title">Modal Title</h2>
  <p id="modal-desc">
    A description of the modal's purpose and content.
  </p>

  <div>
    <!-- Modal content -->
  </div>

  <button type="button" aria-label="Close modal">
    <span aria-hidden="true">&times;</span>
  </button>
</div>`

const reactAccessibleCode = `import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
  ModalClose,
} from '@oxog/modalkit/react'

function AccessibleModal() {
  return (
    <Modal>
      {/* aria-haspopup="dialog" and aria-expanded are added */}
      <ModalTrigger>Open Modal</ModalTrigger>
      <ModalPortal>
        <ModalOverlay />
        <ModalContainer>
          <ModalContent>
            <ModalHeader>
              {/* ModalContent's aria-labelledby points at this title */}
              <ModalTitle>Accessible Modal</ModalTitle>
              {/* No children: renders an icon button with aria-label="Close" */}
              <ModalClose />
            </ModalHeader>

            <ModalBody>
              {/* ModalContent's aria-describedby points at this description */}
              <ModalDescription>
                Your content here.
              </ModalDescription>
            </ModalBody>

            <ModalFooter>
              <ModalClose aria-label="Close dialog">Close</ModalClose>
            </ModalFooter>
          </ModalContent>
        </ModalContainer>
      </ModalPortal>
    </Modal>
  )
}`

const alertDialogCode = `import { createModal, alert } from '@oxog/modalkit'

// Use role="alertdialog" for important alerts
const alertModal = createModal({
  role: 'alertdialog',
  closeOnEscape: false, // Require an explicit choice
  closeOnOverlayClick: false,
})

// The built-in confirm(), alert() and prompt() dialogs
// always use role="alertdialog"
await alert({
  title: 'Session Expired',
  message: 'Your session has expired. Please log in again.',
})`

const keyboardNavCode = `// ModalKit handles these keyboard interactions:

// Tab: Move focus to the next tab stop inside the modal
// Shift + Tab: Move focus to the previous tab stop inside the modal
// Escape: Close the top-most modal (if closeOnEscape is true).
//         Handled by the content element's keydown listener, so focus
//         must be inside the modal - the focus trap guarantees this.
// Enter / Space: native button behavior (not intercepted)

// Focus trap (trapFocus: true, the default) ensures:
// - Tab from the last element wraps to the first
// - Shift+Tab from the first element wraps to the last
// - Focus moved outside the modal is pulled back in
// - Only the top-most modal's trap is active when modals are stacked`

const screenReaderCode = `// What ModalKit provides for screen readers:

// 1. role="dialog" (or "alertdialog") on the content element

// 2. aria-modal="true"
//    - Tells assistive technology that content outside the dialog
//      is inert. ModalKit does NOT add aria-hidden/inert to the rest
//      of the page; it relies on aria-modal (see below).

// 3. aria-labelledby points to the title id (getTitleProps / ModalTitle)

// 4. aria-describedby points to the description id
//    (getDescriptionProps / ModalDescription)

// 5. Focus management
//    - Focus moves into the modal, so the dialog is announced`

const hideBackgroundCode = `// ModalKit relies on aria-modal="true" and the focus trap. It does not
// modify the rest of the page. If you need to support assistive
// technology that ignores aria-modal, mark the app root yourself:
import { createModal } from '@oxog/modalkit'

const app = document.getElementById('app')!

const modal = createModal()

// subscribe() runs before focus is restored on close, so the opener
// inside #app is focusable again in time (onClose runs after that)
modal.subscribe((state) => {
  if (state.open) app.setAttribute('inert', '')
  else app.removeAttribute('inert')
})

// Render the modal outside #app (the default portal target is a
// #modalkit-portal-root div appended to <body>), otherwise it
// becomes inert too.`

const focusIndicatorsCode = `/* Always show focus indicators for accessibility */
.modal-content *:focus {
  outline: 2px solid #8b5cf6;
  outline-offset: 2px;
}

/* Or use focus-visible for keyboard-only focus */
.modal-content *:focus-visible {
  outline: 2px solid #8b5cf6;
  outline-offset: 2px;
}

/* Never remove focus outlines without replacement */
/* BAD: */
*:focus {
  outline: none; /* Don't do this! */
}`

const testingA11yCode = `// Testing accessibility

// 1. Keyboard-only navigation
// - Can you open the modal with keyboard?
// - Can you Tab through all elements?
// - Can you close with Escape?
// - Does focus return to trigger?

// 2. Screen reader testing
// - Is the modal title announced?
// - Is the description announced?
// - Are all interactive elements labeled?
// - Is background content hidden?

// 3. Automated testing tools
// - axe-core
// - Lighthouse accessibility audit
// - WAVE browser extension`

export default function Accessibility() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>Accessibility</h1>
        <p>
          ModalKit implements the core of the WAI-ARIA dialog pattern: dialog
          roles, <code>aria-modal</code>, labelled/described-by wiring, a focus
          trap, Escape to close and focus restoration. Your markup still
          decides much of the result (a visible title, labelled controls,
          focus styles), so test with a keyboard and a screen reader.
        </p>

        <h2>ARIA Attributes</h2>
        <p>
          <code>getContentProps()</code> returns the dialog's ARIA attributes.
          The default label and description ids match the ids returned by{' '}
          <code>getTitleProps()</code> and <code>getDescriptionProps()</code>:
        </p>
        <CodeBlock code={ariaExampleCode} language="typescript" filename="aria.ts" />

        <h2>Accessible Markup</h2>
        <p>
          Here's an example of fully accessible modal markup:
        </p>
        <CodeBlock code={accessibleMarkupCode} language="html" />

        <h2>React Components</h2>
        <p>
          The React components automatically handle ARIA attributes:
        </p>
        <CodeBlock code={reactAccessibleCode} language="tsx" filename="AccessibleModal.tsx" />

        <h2>Alert Dialogs</h2>
        <p>
          Use <code>role="alertdialog"</code> for important messages that
          require user acknowledgment:
        </p>
        <CodeBlock code={alertDialogCode} language="typescript" />

        <h2>Keyboard Navigation</h2>
        <p>
          ModalKit fully supports keyboard navigation:
        </p>
        <CodeBlock code={keyboardNavCode} language="typescript" />

        <h2>Screen Reader Support</h2>
        <p>
          Modals are properly announced to screen readers:
        </p>
        <CodeBlock code={screenReaderCode} language="typescript" />

        <h2>Background Content</h2>
        <p>
          ModalKit does not add <code>aria-hidden</code> or <code>inert</code>{' '}
          to background content. If you need that, toggle it from a state
          subscription:
        </p>
        <CodeBlock code={hideBackgroundCode} language="typescript" />

        <h2>Focus Indicators</h2>
        <p>
          Always maintain visible focus indicators:
        </p>
        <CodeBlock code={focusIndicatorsCode} language="css" filename="focus.css" />

        <h2>Testing Accessibility</h2>
        <p>
          Ensure your modals are accessible by testing:
        </p>
        <CodeBlock code={testingA11yCode} language="typescript" />

        <h2>Accessibility Checklist</h2>
        <ul>
          <li>
            <strong>Role:</strong> Use <code>role="dialog"</code> or{' '}
            <code>role="alertdialog"</code>
          </li>
          <li>
            <strong>Modal indication:</strong> Add <code>aria-modal="true"</code>
          </li>
          <li>
            <strong>Label:</strong> Use <code>aria-labelledby</code> pointing
            to the title
          </li>
          <li>
            <strong>Description:</strong> Use <code>aria-describedby</code> for
            additional context
          </li>
          <li>
            <strong>Focus trap:</strong> Keep focus within the modal
          </li>
          <li>
            <strong>Focus return:</strong> Return focus to trigger on close
          </li>
          <li>
            <strong>Escape key:</strong> Allow closing with Escape (for dialogs)
          </li>
          <li>
            <strong>Focus indicators:</strong> Show visible focus outlines
          </li>
          <li>
            <strong>Close button:</strong> Include an accessible close button
          </li>
        </ul>

        <h2>Common Mistakes</h2>
        <ul>
          <li>
            <strong>Missing title:</strong> Always include a visible title
            with <code>aria-labelledby</code>. <code>ModalContent</code>{' '}
            references the <code>ModalTitle</code>/<code>ModalDescription</code>{' '}
            that are rendered (custom <code>id</code>s included) and omits the
            attribute when there is none. With the core props getters,{' '}
            <code>getContentProps()</code> references the ids returned by{' '}
            <code>getTitleProps()</code>/<code>getDescriptionProps()</code>:
            render those elements or pass <code>ariaLabelledBy</code>/
            <code>ariaDescribedBy</code>.
          </li>
          <li>
            <strong>Removing focus outlines:</strong> Never remove focus
            indicators without a replacement
          </li>
          <li>
            <strong>No close button:</strong> Always provide a way to close
            the modal
          </li>
          <li>
            <strong>Focus escaping:</strong> Ensure focus cannot leave the modal
          </li>
          <li>
            <strong>Missing labels:</strong> All interactive elements need
            accessible labels
          </li>
        </ul>
      </div>
    </div>
  )
}
