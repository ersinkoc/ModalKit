import CodeBlock from '../../components/CodeBlock'

const createModalCode = `import { createModal, type Modal, type ModalConfig } from '@oxog/modalkit'

// createModal(config?: ModalConfig): Modal
const config: ModalConfig = { closeOnEscape: true }
const modal: Modal = createModal(config)`

const modalConfigCode = `interface ModalConfig {
  // State
  open?: boolean                // Open on creation (same as defaultOpen)
  defaultOpen?: boolean         // Open on creation (default: false)

  // Behavior
  closeOnEscape?: boolean       // default: true
  closeOnOverlayClick?: boolean // default: true
  preventScroll?: boolean       // Lock body scroll (default: true)
  scrollBehavior?: 'inside' | 'outside' // Container overflow (default: 'inside')
  trapFocus?: boolean           // default: true
  stackable?: boolean           // false closes other modals on open (default: true)
  closeOnStackedOpen?: boolean  // Close when another modal opens (default: false)

  // Focus
  autoFocus?: boolean           // default: true
  restoreFocus?: boolean        // default: true
  initialFocusRef?: HTMLElement | (() => HTMLElement | null) | null
  finalFocusRef?: HTMLElement | (() => HTMLElement | null) | null

  // Animation
  animated?: boolean            // default: false
  animationDuration?: number    // ms (default: 200)

  // Portal
  portalTarget?: HTMLElement | string | null // element or selector (default: #modalkit-portal-root in body)
  disablePortal?: boolean       // React: render in place (default: false)

  // Accessibility
  id?: string                   // Base for generated ids
  role?: 'dialog' | 'alertdialog' // default: 'dialog'
  ariaLabel?: string
  ariaLabelledBy?: string       // default: getTitleProps().id
  ariaDescribedBy?: string      // default: getDescriptionProps().id

  // Callbacks
  onOpen?: () => void
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  onAnimationStart?: (type: 'enter' | 'exit') => void
  onAnimationEnd?: (type: 'enter' | 'exit') => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void  // preventDefault() keeps it open
  onOverlayClick?: (event: MouseEvent) => void      // preventDefault() keeps it open
}`

const modalInterfaceCode = `import type {
  ModalConfig, ModalState, AnimationState, PortalProps, TriggerProps, OverlayProps,
  ContainerProps, ContentProps, TitleProps, DescriptionProps, CloseButtonProps,
} from '@oxog/modalkit'

interface Modal {
  // State
  isOpen(): boolean
  isMounted(): boolean
  getState(): ModalState
  subscribe(callback: (state: ModalState) => void): () => void
  getStackOrder(): number
  isTopMost(): boolean
  isAnimating(): boolean
  getAnimationState(): AnimationState

  // Actions
  open(): void
  close(): void
  toggle(): void
  focusFirst(): void
  focusLast(): void
  contains(element: Element | null): boolean
  getPortalTarget(): HTMLElement

  // Props getters
  getPortalProps(): PortalProps
  getTriggerProps(): TriggerProps
  getOverlayProps(): OverlayProps
  getContainerProps(): ContainerProps
  getContentProps(): ContentProps
  getTitleProps(id?: string): TitleProps
  getDescriptionProps(id?: string): DescriptionProps
  getCloseButtonProps(): CloseButtonProps

  // Configuration and cleanup
  getConfig(): ModalConfig
  setConfig(config: Partial<ModalConfig>): void
  destroy(): void
}`

const modalStateCode = `type AnimationState = 'idle' | 'entering' | 'entered' | 'exiting' | 'exited'

interface ModalState {
  open: boolean
  animationState: AnimationState
  stackOrder: number   // 1-based position in the stack
  isTopMost: boolean
  mounted: boolean     // true while open or animating out
}`

const propsGettersCode = `import type { AnimationState } from '@oxog/modalkit'

interface TriggerProps {
  type: 'button'
  'aria-haspopup': 'dialog'
  'aria-expanded': boolean
  'data-modalkit-trigger': ''
  onClick: (e: MouseEvent) => void
}

interface OverlayProps {
  ref: (el: HTMLElement | null) => void
  'data-modalkit-overlay': ''
  'data-state': AnimationState
  style: { position: 'fixed'; inset: '0'; zIndex: number }
  onClick: (e: MouseEvent) => void
}

interface ContainerProps {
  ref: (el: HTMLElement | null) => void
  'data-modalkit-container': ''
  'data-state': AnimationState
  style: {
    position: 'fixed'; inset: '0'; display: 'flex'
    alignItems: string; justifyContent: string; zIndex: number; overflow: string
  }
  onClick: (e: MouseEvent) => void
}

interface ContentProps {
  ref: (el: HTMLElement | null) => void
  role: 'dialog' | 'alertdialog'
  'aria-modal': true
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'data-modalkit-content': ''
  'data-state': AnimationState
  tabIndex: -1
  onKeyDown: (e: KeyboardEvent) => void
}

interface TitleProps { id: string; 'data-modalkit-title': '' }
interface DescriptionProps { id: string; 'data-modalkit-description': '' }

interface CloseButtonProps {
  type: 'button'
  'aria-label': string // 'Close'
  'data-modalkit-close': ''
  onClick: (e: MouseEvent) => void
}

// Handlers take DOM events. useModal() (React) returns the same getters with
// handlers that also accept React events, so they spread onto JSX elements.`

const dialogFunctionsCode = `import { confirm, alert, prompt } from '@oxog/modalkit'
import type { ConfirmOptions, AlertOptions, PromptOptions } from '@oxog/modalkit'

// confirm(message: string | ConfirmOptions): Promise<boolean>
// confirm(options: ConfirmOptionsAdvanced): Promise<string | boolean>
const confirmOptions: ConfirmOptions = {
  title: 'Delete?',      // optional
  message: 'This cannot be undone.',
  confirmText: 'Delete', // default: 'Confirm'
  cancelText: 'Keep',    // default: 'Cancel'
  variant: 'danger',     // 'default' | 'danger' | 'warning'
  closeOnEscape: true,   // default: true
  closeOnOverlayClick: false, // default: false (true: overlay click resolves false)
}
const ok: boolean = await confirm(confirmOptions)

// alert(message: string | AlertOptions): Promise<void>
const alertOptions: AlertOptions = {
  title: 'Saved',        // optional
  message: 'Your changes were saved.',
  confirmText: 'OK',     // default: 'OK'
  variant: 'success',    // 'default' | 'success' | 'warning' | 'error' | 'info'
  closeOnOverlayClick: false, // default: false
}
await alert(alertOptions)

// prompt(message: string | PromptOptions): Promise<string | null>
const promptOptions: PromptOptions = {
  title: 'Rename',
  message: 'New name:',  // optional
  defaultValue: 'Untitled',
  placeholder: 'Name',
  type: 'text',          // 'text' | 'password' | 'email' | 'number' | 'tel' | 'url'
  required: true,
  minLength: 1,
  maxLength: 50,
  validate: (value) => value.trim() !== '' || 'Name cannot be blank',
  confirmText: 'OK',     // default: 'OK'
  cancelText: 'Cancel',  // default: 'Cancel'
  closeOnOverlayClick: false, // default: false (true: overlay click resolves null)
}
const name: string | null = await prompt(promptOptions)`

const stackFunctionsCode = `import { modalStack } from '@oxog/modalkit'

modalStack.count()          // number of open modals
modalStack.isEmpty()        // boolean
modalStack.getAll()         // Modal[] (bottom to top)
modalStack.getTopMost()     // Modal | null
modalStack.getByOrder(1)    // Modal | null (1-based)
modalStack.closeTopMost()   // close the top modal
modalStack.closeAll()       // close all, top to bottom

// Events: 'push' | 'pop' receive the modal, 'change' receives all open modals
const unsubscribe = modalStack.on('change', (modals) => console.log(modals.length))
unsubscribe()`

const reactComponentsCode = `import { useState } from 'react'
import {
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

function Example() {
  const [open, setOpen] = useState(false)

  return (
    // Modal: every ModalConfig option as a prop, plus open/defaultOpen/onOpenChange
    <Modal open={open} onOpenChange={setOpen} closeOnOverlayClick animated>
      {/* ModalTrigger: renders a <button>; asChild clones its child instead */}
      <ModalTrigger asChild>
        <button className="btn">Open</button>
      </ModalTrigger>

      {/* ModalPortal: renders while mounted; container?: HTMLElement */}
      <ModalPortal>
        {/* ModalOverlay: className?, style?, children? */}
        <ModalOverlay className="overlay" />

        {/* ModalContainer: position?: 'center' | 'top', className?, style? */}
        <ModalContainer position="center">
          {/* ModalContent: size?: 'sm' | 'md' | 'lg' | 'xl' | 'full', role?, aria-label? */}
          <ModalContent size="md" className="content">
            <ModalHeader>
              <ModalTitle>Title</ModalTitle>
              <ModalClose />
            </ModalHeader>
            <ModalBody>
              <ModalDescription>Description</ModalDescription>
            </ModalBody>
            <ModalFooter>
              {/* ModalClose: asChild?, aria-label? ('Close' only when it has no text) */}
              <ModalClose asChild>
                <button className="btn">Done</button>
              </ModalClose>
            </ModalFooter>
          </ModalContent>
        </ModalContainer>
      </ModalPortal>
    </Modal>
  )
}

// ConfirmDialog / AlertDialog / PromptDialog: see the Dialogs page.
// ModalProvider + useModalContext(): registry with openModal / closeModal / closeAll.`

const reactHooksCode = `import {
  useModal,
  useConfirm,
  useAlert,
  usePrompt,
  modals,
} from '@oxog/modalkit/react'

function Hooks() {
  // useModal(config?: ModalConfig): UseModalReturn
  // { isOpen, animationState, stackOrder, isTopMost, open, close, toggle,
  //   focusFirst, focusLast, get*Props getters, modal }
  const modal = useModal({ closeOnEscape: true })

  // (options: string | ConfirmOptions | ConfirmOptionsAdvanced) => Promise<boolean | string>
  const confirm = useConfirm()
  // (options: string | AlertOptions) => Promise<void>
  const alert = useAlert()
  // (options: string | PromptOptions) => Promise<string | null>
  const prompt = usePrompt()

  const run = async () => {
    if (await confirm('Continue?')) {
      const name = await prompt({ title: 'Name' })
      await alert(name ?? 'Cancelled')
    }
  }

  return <button onClick={run}>{modal.isOpen ? 'Open' : 'Run'}</button>
}

// The hooks need no provider. modals.confirm / modals.alert / modals.prompt
// are the same functions without a hook.
void modals.alert('Hello')`

const utilityFunctionsCode = `import { createFocusTrap, scrollLock } from '@oxog/modalkit'

// Focus trap
const focusTrap = createFocusTrap({
  container: document.getElementById('panel')!,
  initialFocus: null,             // element, () => element, or false
  fallbackFocus: null,
  returnFocus: null,              // element to focus on deactivate
  returnFocusOnDeactivate: true,  // default: true
  escapeDeactivates: true,        // default: true
  clickOutsideDeactivates: false, // default: false
  allowOutsideClick: false,       // boolean | (e: MouseEvent) => boolean
  onActivate: () => {},
  onDeactivate: () => {},
})

focusTrap.activate()
focusTrap.pause()
focusTrap.unpause()
focusTrap.isActive()  // boolean
focusTrap.isPaused()  // boolean
focusTrap.deactivate()

// Scroll lock (reference counted singleton shared by all modals)
scrollLock.lock()
scrollLock.isLocked() // true
scrollLock.unlock()`

export default function ApiReference() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>API Reference</h1>
        <p>
          Complete API documentation for ModalKit. This reference covers the
          core library and React adapter.
        </p>

        <h2>Core API</h2>

        <h3>createModal</h3>
        <p>Creates a new modal instance.</p>
        <CodeBlock code={createModalCode} language="typescript" />

        <h3>ModalConfig</h3>
        <p>Configuration options for modal creation:</p>
        <CodeBlock code={modalConfigCode} language="typescript" />

        <h3>Modal Interface</h3>
        <p>Methods and properties available on a modal instance:</p>
        <CodeBlock code={modalInterfaceCode} language="typescript" />

        <h3>ModalState</h3>
        <p>The state object returned by <code>getState()</code>:</p>
        <CodeBlock code={modalStateCode} language="typescript" />

        <h3>Props Getters</h3>
        <p>Return types for props getter functions:</p>
        <CodeBlock code={propsGettersCode} language="typescript" />

        <h2>Dialog Functions</h2>
        <p>Built-in dialog utilities:</p>
        <CodeBlock code={dialogFunctionsCode} language="typescript" />

        <h2>Modal Stack</h2>
        <p>Inspect and manage open modals with the <code>modalStack</code> singleton:</p>
        <CodeBlock code={stackFunctionsCode} language="typescript" />

        <h2>React Components</h2>
        <p>
          React component API (<code>@oxog/modalkit/react</code>). The React
          components apply small inline default styles that{' '}
          <code>style</code> overrides:
        </p>
        <CodeBlock code={reactComponentsCode} language="tsx" />

        <h2>React Hooks</h2>
        <p>React hooks API:</p>
        <CodeBlock code={reactHooksCode} language="tsx" />

        <h2>Utilities</h2>
        <p>Low-level building blocks used by <code>createModal</code>:</p>
        <CodeBlock code={utilityFunctionsCode} language="typescript" />

        <h2>Types</h2>
        <p>
          These types are exported from <code>@oxog/modalkit</code>:
        </p>
        <ul>
          <li><code>ModalConfig</code></li>
          <li><code>Modal</code></li>
          <li><code>ModalState</code></li>
          <li><code>AnimationState</code></li>
          <li><code>TriggerProps</code></li>
          <li><code>OverlayProps</code></li>
          <li><code>ContentProps</code></li>
          <li><code>TitleProps</code></li>
          <li><code>DescriptionProps</code></li>
          <li><code>CloseButtonProps</code></li>
          <li><code>ContainerProps</code></li>
          <li><code>PortalProps</code></li>
          <li><code>ConfirmOptions</code></li>
          <li><code>ConfirmOptionsAdvanced</code></li>
          <li><code>ConfirmButton</code></li>
          <li><code>AlertOptions</code></li>
          <li><code>PromptOptions</code></li>
          <li><code>FocusTrap</code>, <code>FocusTrapConfig</code></li>
          <li><code>ModalStack</code>, <code>StackEvent</code>, <code>ScrollLock</code></li>
          <li><code>AnimationType</code></li>
        </ul>
      </div>
    </div>
  )
}
