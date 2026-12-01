import CodeBlock from '../../components/CodeBlock'

const basicModalCode = `import { useState } from 'react'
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
          {/* Overlay is the backdrop */}
          <ModalOverlay className="fixed inset-0 bg-black/50" />

          {/* Container centers the content */}
          <ModalContainer className="fixed inset-0 flex items-center justify-center">
            {/* Content is the modal box */}
            <ModalContent className="bg-white rounded-lg p-6 max-w-md">
              <ModalTitle>Modal Title</ModalTitle>
              <ModalDescription>
                This is a description of the modal.
              </ModalDescription>
              <p>Your content goes here.</p>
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

const controlledModalCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalClose,
} from '@oxog/modalkit/react'

function ControlledModal() {
  const [open, setOpen] = useState(false)

  const handleSave = async () => {
    await saveData()
    setOpen(false)
  }

  return (
    <>
      <button onClick={() => setOpen(true)}>
        Open Modal
      </button>

      <Modal open={open} onOpenChange={setOpen}>
        <ModalPortal>
          <ModalOverlay className="fixed inset-0 bg-black/50" />
          <ModalContainer className="fixed inset-0 flex items-center justify-center">
            <ModalContent className="bg-white rounded-lg p-6">
              <h2>Controlled Modal</h2>
              <p>State is managed externally.</p>
              <ModalClose>Cancel</ModalClose>
              <button onClick={handleSave}>Save</button>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}`

const useModalHookCode = `import { useModal } from '@oxog/modalkit/react'

function CustomModal() {
  const modal = useModal({
    closeOnEscape: true,
    closeOnOverlayClick: true,
    trapFocus: true,
    onOpen: () => console.log('Opened'),
    onClose: () => console.log('Closed'),
  })

  // The getters spread straight onto elements (handlers accept React events)
  return (
    <>
      <button {...modal.getTriggerProps()}>Open</button>

      {modal.isOpen && (
        <>
          <div {...modal.getOverlayProps()} className="overlay" />
          <div {...modal.getContainerProps()}>
            <div {...modal.getContentProps()} className="content">
              <h2 {...modal.getTitleProps()}>Title</h2>
              <p {...modal.getDescriptionProps()}>Description</p>
              <button {...modal.getCloseButtonProps()}>Close</button>
            </div>
          </div>
        </>
      )}
    </>
  )
}`

const asChildPatternCode = `import { Modal, ModalTrigger, ModalClose } from '@oxog/modalkit/react'

function AsChildExample() {
  return (
    <Modal>
      {/* Without asChild: renders its own <button> around the children */}
      <ModalTrigger>Open</ModalTrigger>

      {/* With asChild: props (onClick, aria-*, data-*) are merged onto the child */}
      <ModalTrigger asChild>
        <a href="#settings" className="link">Open settings</a>
      </ModalTrigger>

      {/* Same for ModalClose. The child's own onClick runs first;
          event.preventDefault() there keeps the modal open */}
      <ModalClose asChild>
        <button className="btn" onClick={(e) => { if (!window.confirm('Discard changes?')) e.preventDefault() }}>
          Done
        </button>
      </ModalClose>
    </Modal>
  )
}`

const animatedModalCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
} from '@oxog/modalkit/react'
import './modal.css' // keyframes keyed on [data-state] - see the Animation page

function AnimatedModal() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>

      {/* animated keeps the modal mounted while data-state is "exiting" */}
      <Modal open={open} onOpenChange={setOpen} animated animationDuration={200}>
        <ModalPortal>
          <ModalOverlay className="modal-overlay" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} />
          <ModalContainer>
            <ModalContent className="modal-content">
              <ModalTitle>Animated Modal</ModalTitle>
              <button onClick={() => setOpen(false)}>Close</button>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}`

const typeScriptCode = `import { useState } from 'react'
import type { ModalConfig, ModalState } from '@oxog/modalkit'
import {
  Modal,
  ModalPortal,
  ModalContainer,
  ModalContent,
  ModalTitle,
  type ModalProps,
  type ModalContentProps,
} from '@oxog/modalkit/react'

// Typing a custom modal component
interface MyModalProps {
  title: string
  onConfirm: () => void
  size?: ModalContentProps['size']
  config?: Omit<ModalProps, 'children'>
}

function MyModal({ title, onConfirm, size = 'md', config }: MyModalProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Modal {...config} open={open} onOpenChange={setOpen}>
        <ModalPortal>
          <ModalContainer>
            <ModalContent size={size}>
              <ModalTitle>{title}</ModalTitle>
              <button onClick={onConfirm}>Confirm</button>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}

const defaults: ModalConfig = { closeOnOverlayClick: false }
const logState = (state: ModalState) => console.log(state.open, state.animationState)`

export default function ReactGuide() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>React Guide</h1>
        <p>
          Complete guide to using ModalKit with React. Learn about components,
          hooks, and best practices for building modals in React applications.
        </p>

        <h2>Basic Modal</h2>
        <p>
          Create a modal using compound components. No provider is needed.
        </p>
        <CodeBlock code={basicModalCode} language="tsx" filename="MyModal.tsx" />

        <h2>Controlled Mode</h2>
        <p>
          Control modal state externally with <code>open</code> and <code>onOpenChange</code> props:
        </p>
        <CodeBlock code={controlledModalCode} language="tsx" filename="ControlledModal.tsx" />

        <h2>useModal Hook</h2>
        <p>
          For full control over the markup, use the <code>useModal</code>{' '}
          hook. Its props getters spread straight onto React elements: their
          handlers accept React events (and DOM events) and pass the DOM event
          to callbacks such as <code>onOverlayClick</code>:
        </p>
        <CodeBlock code={useModalHookCode} language="tsx" filename="CustomModal.tsx" />

        <h2>asChild Pattern</h2>
        <p>
          <code>ModalTrigger</code> and <code>ModalClose</code> render their own{' '}
          <code>&lt;button&gt;</code>. Use <code>asChild</code> to merge their
          props onto your element instead of nesting a button in a button.
          The element keeps its own <code>ref</code>, <code>className</code>{' '}
          and <code>style</code>, and its own <code>onClick</code> runs first
          (call <code>event.preventDefault()</code> to skip ModalKit&apos;s
          handler):
        </p>
        <CodeBlock code={asChildPatternCode} language="tsx" />

        <h2>Animations</h2>
        <p>
          Set <code>animated</code> and animate the <code>data-state</code>{' '}
          attribute with CSS keyframes:
        </p>
        <CodeBlock code={animatedModalCode} language="tsx" filename="AnimatedModal.tsx" />

        <h2>TypeScript</h2>
        <p>
          ModalKit is fully typed. Import types as needed:
        </p>
        <CodeBlock code={typeScriptCode} language="tsx" />

        <h2>Component Reference</h2>
        <ul>
          <li>
            <code>Modal</code> - Root component, manages state
          </li>
          <li>
            <code>ModalPortal</code> - Renders children in a portal
          </li>
          <li>
            <code>ModalOverlay</code> - Backdrop element
          </li>
          <li>
            <code>ModalContainer</code> - Positions the content
          </li>
          <li>
            <code>ModalContent</code> - Main content wrapper
          </li>
          <li>
            <code>ModalTitle</code> - Title (sets aria-labelledby)
          </li>
          <li>
            <code>ModalDescription</code> - Description (sets aria-describedby)
          </li>
          <li>
            <code>ModalClose</code> - Closes the modal on click
          </li>
          <li>
            <code>ModalTrigger</code> - Opens the modal on click
          </li>
          <li>
            <code>ModalHeader</code>, <code>ModalBody</code>,{' '}
            <code>ModalFooter</code> - Layout wrappers
          </li>
          <li>
            <code>ConfirmDialog</code>, <code>AlertDialog</code>,{' '}
            <code>PromptDialog</code> - Ready-made dialogs
          </li>
          <li>
            <code>ModalProvider</code> - Optional; only needed for{' '}
            <code>useModalContext()</code>
          </li>
        </ul>

        <h2>Best Practices</h2>
        <ul>
          <li>
            Prefer compound components for declarative modals
          </li>
          <li>
            Use <code>useModal</code> hook for complex custom modals
          </li>
          <li>
            Always include <code>ModalTitle</code> for accessibility
          </li>
          <li>
            Respect <code>prefers-reduced-motion</code> when enabling animations
          </li>
          <li>
            Use controlled mode when you need external state management
          </li>
        </ul>
      </div>
    </div>
  )
}
