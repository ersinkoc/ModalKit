import CodeBlock from '../../components/CodeBlock'

const configOptionsCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({
  // Initial state
  defaultOpen: false,        // Open immediately on creation (default: false)

  // Behavior
  closeOnEscape: true,       // Close when Escape is pressed inside the modal
  closeOnOverlayClick: true, // Close when clicking the overlay/container
  preventScroll: true,       // Lock body scroll while open
  scrollBehavior: 'inside',  // Container overflow: 'inside' (auto) | 'outside' (hidden)
  trapFocus: true,           // Keep Tab/Shift+Tab inside the modal
  autoFocus: true,           // Focus initialFocusRef or the first control on open
  restoreFocus: true,        // Return focus to the opener on close

  // Stacking
  stackable: true,           // false: close other open modals when this one opens
  closeOnStackedOpen: false, // true: close this modal when another one opens

  // Animation
  animated: true,            // Drive data-state through entering/exiting
  animationDuration: 200,    // Duration in milliseconds

  // Accessibility
  role: 'dialog',            // 'dialog' | 'alertdialog'
  ariaLabelledBy: undefined, // Defaults to the id from getTitleProps()
  ariaDescribedBy: undefined,// Defaults to the id from getDescriptionProps()

  // Callbacks
  onOpen: () => console.log('Modal opened'),
  onClose: () => console.log('Modal closed'),
  onOpenChange: (open) => console.log('State:', open),
})`

const vanillaExampleCode = `import { createModal } from '@oxog/modalkit'

// Props getters return React-style props; apply them to DOM elements
function applyProps(el: HTMLElement, props: object): HTMLElement {
  for (const [key, value] of Object.entries(props)) {
    if (key === 'ref') value(el)
    else if (key === 'style') Object.assign(el.style, value)
    else if (key === 'onClick') el.addEventListener('click', value)
    else if (key === 'onKeyDown') el.addEventListener('keydown', value)
    else if (key === 'tabIndex') el.tabIndex = value
    else if (value !== undefined) el.setAttribute(key, String(value))
  }
  return el
}

const modal = createModal({
  closeOnEscape: true,
  closeOnOverlayClick: true,
  trapFocus: true,
  preventScroll: true,
})

const byId = (id: string) => document.getElementById(id)!
const trigger = byId('trigger')
const root = byId('modal-root')
const overlay = byId('overlay')
const container = byId('container')

applyProps(trigger, modal.getTriggerProps())    // click opens the modal
applyProps(container, modal.getContainerProps()) // backdrop click closes
applyProps(byId('content'), modal.getContentProps())     // role, aria-*, Escape
applyProps(byId('title'), modal.getTitleProps())
applyProps(byId('description'), modal.getDescriptionProps())
applyProps(byId('close'), modal.getCloseButtonProps())

// Keep the snapshot attributes in sync with the state
modal.subscribe((state) => {
  root.hidden = !state.mounted
  trigger.setAttribute('aria-expanded', String(state.open))
  // z-index depends on the position in the modal stack
  overlay.style.zIndex = String(modal.getOverlayProps().style.zIndex)
  container.style.zIndex = String(modal.getContainerProps().style.zIndex)
})`

const vanillaHtmlCode = `<button id="trigger">Open Modal</button>

<div id="modal-root" hidden>
  <div id="overlay" style="position: fixed; inset: 0; background: rgb(0 0 0 / 0.5)"></div>
  <div id="container">
    <div id="content" class="dialog">
      <h2 id="title">Modal Title</h2>
      <p id="description">This is the modal content.</p>
      <button id="close">Close</button>
    </div>
  </div>
</div>`

const reactBasicCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalClose,
} from '@oxog/modalkit/react'

function BasicModal() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)}>Open Modal</button>

      <Modal open={open} onOpenChange={setOpen}>
        <ModalPortal>
          <ModalOverlay className="fixed inset-0 bg-black/60" />
          <ModalContainer className="fixed inset-0 flex items-center justify-center">
            <ModalContent className="bg-white rounded-xl p-6 max-w-md">
              <ModalTitle>Hello World!</ModalTitle>
              <p>This is a basic modal.</p>
              <ModalClose>Close</ModalClose>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}`

const controlledModalCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
} from '@oxog/modalkit/react'

function ControlledModal() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button onClick={() => setIsOpen(true)}>
        Open Modal
      </button>

      <Modal open={isOpen} onOpenChange={setIsOpen}>
        <ModalPortal>
          <ModalOverlay className="fixed inset-0 bg-black/60" />
          <ModalContainer className="fixed inset-0 flex items-center justify-center">
            <ModalContent className="bg-white rounded-xl p-6 max-w-md">
              <ModalTitle>Controlled Modal</ModalTitle>
              <p>This modal's state is controlled externally.</p>
              <button onClick={() => setIsOpen(false)}>
                Close
              </button>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}`

const useModalHookCode = `import { useModal } from '@oxog/modalkit/react'

function UseModalExample() {
  const modal = useModal({
    closeOnEscape: true,
    onOpen: () => console.log('Opened!'),
    onClose: () => console.log('Closed!'),
  })

  // The getters' handlers take DOM events, so pass React's nativeEvent
  const { onClick: onContainerClick, ...container } = modal.getContainerProps()
  const { onKeyDown, ...content } = modal.getContentProps()

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-expanded={modal.isOpen} onClick={modal.open}>
        Open
      </button>

      {modal.isOpen && (
        <div {...container} onClick={(e) => onContainerClick(e.nativeEvent)}>
          <div {...content} className="content" onKeyDown={(e) => onKeyDown(e.nativeEvent)}>
            <h2 {...modal.getTitleProps()}>Title</h2>
            <p {...modal.getDescriptionProps()}>Description</p>
            <button type="button" onClick={modal.close}>Close</button>
          </div>
        </div>
      )}
    </>
  )
}`

export default function BasicModal() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>Basic Modal</h1>
        <p>
          Learn how to create and configure basic modals with ModalKit. This
          guide covers configuration options, vanilla JavaScript usage, and
          React integration.
        </p>

        <h2>Configuration Options</h2>
        <p>
          The <code>createModal</code> function accepts a configuration object
          with the following options:
        </p>
        <CodeBlock code={configOptionsCode} language="typescript" filename="config.ts" />

        <h2>Vanilla JavaScript</h2>
        <p>
          Here's a complete example of using ModalKit without a framework.
          The props getters return plain objects; a small helper applies them
          to DOM elements:
        </p>

        <h3>HTML Structure</h3>
        <CodeBlock code={vanillaHtmlCode} language="html" filename="index.html" />

        <h3>JavaScript</h3>
        <CodeBlock code={vanillaExampleCode} language="typescript" filename="modal.ts" />

        <h2>React Usage</h2>

        <h3>Basic Component</h3>
        <p>
          The simplest way to create a modal in React using compound components:
        </p>
        <CodeBlock code={reactBasicCode} language="tsx" filename="BasicModal.tsx" />

        <h3>Controlled Mode</h3>
        <p>
          For full control over the modal state, use controlled mode:
        </p>
        <CodeBlock code={controlledModalCode} language="tsx" filename="ControlledModal.tsx" />

        <h3>Using the Hook</h3>
        <p>
          For maximum flexibility, use the <code>useModal</code> hook directly:
        </p>
        <CodeBlock code={useModalHookCode} language="tsx" filename="UseModalExample.tsx" />

        <h2>Props Getters</h2>
        <p>
          ModalKit provides several props getter functions that return the
          appropriate attributes for each element:
        </p>
        <ul>
          <li>
            <code>getTriggerProps()</code> - Props for the trigger button
          </li>
          <li>
            <code>getOverlayProps()</code> - Props for the backdrop overlay
          </li>
          <li>
            <code>getContainerProps()</code> - Props for the positioning
            container (clicks on it count as backdrop clicks)
          </li>
          <li>
            <code>getContentProps()</code> - Props for the dialog element
            (role, aria-*, Escape handling, focus-trap ref)
          </li>
          <li>
            <code>getTitleProps()</code> - Props for the modal title
          </li>
          <li>
            <code>getDescriptionProps()</code> - Props for the modal description
          </li>
          <li>
            <code>getCloseButtonProps()</code> - Props for the close button
          </li>
        </ul>

        <h2>Best Practices</h2>
        <ul>
          <li>
            Always include a way to close the modal (close button, overlay click,
            or Escape key)
          </li>
          <li>
            Use descriptive titles and descriptions for accessibility
          </li>
          <li>
            Enable focus trapping to keep keyboard users within the modal
          </li>
          <li>
            Prevent body scroll when the modal is open for better UX
          </li>
          <li>
            Consider using animations for a polished feel
          </li>
        </ul>
      </div>
    </div>
  )
}
