import CodeBlock from '../../components/CodeBlock'
import { Link } from 'react-router-dom'

const installCode = `# npm
npm install @oxog/modalkit

# yarn
yarn add @oxog/modalkit

# pnpm
pnpm add @oxog/modalkit`

const basicSetupCode = `import { createModal } from '@oxog/modalkit'

// Create a modal instance
const modal = createModal({
  closeOnEscape: true,
  closeOnOverlayClick: true,
  trapFocus: true,
  preventScroll: true,
})

// Open the modal
modal.open()

// Close the modal
modal.close()

// Check if modal is open
console.log(modal.isOpen()) // false`

const propsGettersCode = `// Props getters return React-style props (ref, onClick, onKeyDown, style,
// aria-* and data-* attributes). In React you spread them; for plain DOM
// elements a small helper applies them:
function applyProps(el: HTMLElement, props: object): HTMLElement {
  for (const [key, value] of Object.entries(props)) {
    if (key === 'ref') value(el) // registers the element with the modal
    else if (key === 'style') Object.assign(el.style, value)
    else if (key === 'onClick') el.addEventListener('click', value)
    else if (key === 'onKeyDown') el.addEventListener('keydown', value)
    else if (key === 'tabIndex') el.tabIndex = value
    else if (value !== undefined) el.setAttribute(key, String(value))
  }
  return el
}

applyProps(triggerButton, modal.getTriggerProps())
applyProps(overlayEl, modal.getOverlayProps())
applyProps(containerEl, modal.getContainerProps())
applyProps(contentEl, modal.getContentProps()) // role, aria-modal, Escape handling
applyProps(titleEl, modal.getTitleProps())
applyProps(descriptionEl, modal.getDescriptionProps())
applyProps(closeButton, modal.getCloseButtonProps())`

const subscribeCode = `// Subscribe to state changes
const unsubscribe = modal.subscribe((state) => {
  console.log('open:', state.open)
  console.log('animationState:', state.animationState)

  // Show the modal markup while it is mounted
  modalRoot.hidden = !state.mounted
  triggerButton.setAttribute('aria-expanded', String(state.open))
})

// Later, unsubscribe when done
unsubscribe()`

const reactSetupCode = `// No provider is needed for the compound components or for
// useModal / useConfirm / useAlert / usePrompt.
import { Modal, ModalPortal, ModalContent } from '@oxog/modalkit/react'

// <ModalProvider> is only required if you use useModalContext()
// (its openModal / closeModal / closeAll registry).`

const reactUsageCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalDescription,
  ModalClose,
} from '@oxog/modalkit/react'

function MyModal() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)}>Open Modal</button>

      <Modal open={open} onOpenChange={setOpen}>
        <ModalPortal>
          <ModalOverlay className="fixed inset-0 bg-black/60" />
          <ModalContainer className="fixed inset-0 flex items-center justify-center">
            <ModalContent className="bg-white rounded-xl p-6 max-w-md">
              <ModalTitle>Modal Title</ModalTitle>
              <ModalDescription>
                This is a description of the modal content.
              </ModalDescription>
              <p>Your modal content goes here.</p>
              <div className="flex gap-2 mt-4">
                <ModalClose>Cancel</ModalClose>
                <button>Confirm</button>
              </div>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}`

export default function GettingStarted() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>Getting Started</h1>
        <p>
          ModalKit is a zero-dependency, headless modal and dialog library for
          modern web applications. It provides complete control over styling
          while handling all the complex accessibility and behavior requirements.
        </p>

        <h2>Installation</h2>
        <p>Install ModalKit using your preferred package manager:</p>
        <CodeBlock code={installCode} language="bash" />

        <h2>Core Concepts</h2>
        <p>
          ModalKit uses a <strong>factory function pattern</strong> to create modal
          instances. Each modal is an independent unit with its own state and
          configuration.
        </p>

        <h3>Creating a Modal</h3>
        <p>
          Use the <code>createModal</code> function to create a new modal instance:
        </p>
        <CodeBlock code={basicSetupCode} language="typescript" />

        <h3>Props Getters</h3>
        <p>
          ModalKit uses the <strong>props getters pattern</strong> for maximum
          flexibility. Instead of rendering elements for you, it provides props
          that you apply to your own elements:
        </p>
        <CodeBlock code={propsGettersCode} language="typescript" />

        <h3>State Subscription</h3>
        <p>
          Subscribe to modal state changes to update your UI reactively:
        </p>
        <CodeBlock code={subscribeCode} language="typescript" />

        <h2>React Integration</h2>
        <p>
          ModalKit provides first-class React support with hooks and compound
          components.
        </p>

        <h3>Setup</h3>
        <p>
          No provider is needed for the components and hooks. Import them
          directly:
        </p>
        <CodeBlock code={reactSetupCode} language="tsx" />

        <h3>Using Components</h3>
        <p>
          Use the compound component pattern for a declarative API:
        </p>
        <CodeBlock code={reactUsageCode} language="tsx" />

        <h2>Key Features</h2>
        <ul>
          <li>
            <strong>Zero Dependencies:</strong> No external libraries required
          </li>
          <li>
            <strong>Headless core:</strong> No CSS shipped; the React components
            apply small inline defaults that you can override with{' '}
            <code>style</code>/<code>className</code>
          </li>
          <li>
            <strong>Accessible:</strong> <code>dialog</code>/<code>alertdialog</code>{' '}
            roles, <code>aria-modal</code>, labelled/described-by wiring,
            focus trap and focus restoration
          </li>
          <li>
            <strong>Type Safe:</strong> Written in strict TypeScript
          </li>
          <li>
            <strong>Small:</strong> ~7 KB min+gzip for the core, ~11.5 KB
            together with the React adapter (measured on the 1.1.0 build)
          </li>
          <li>
            <strong>Flexible:</strong> Framework-agnostic core usable from
            vanilla JS; a React adapter is included
          </li>
        </ul>

        <h2>Next Steps</h2>
        <p>Now that you have the basics, explore more features:</p>
        <ul>
          <li>
            <Link to="/docs/basic" className="link">Basic Modal</Link> - Learn
            the fundamentals
          </li>
          <li>
            <Link to="/docs/dialogs" className="link">Dialogs</Link> - Use
            built-in confirm, alert, and prompt
          </li>
          <li>
            <Link to="/docs/animation" className="link">Animation</Link> -
            Add smooth transitions
          </li>
          <li>
            <Link to="/docs/accessibility" className="link">Accessibility</Link> -
            Learn about a11y features
          </li>
        </ul>
      </div>
    </div>
  )
}
