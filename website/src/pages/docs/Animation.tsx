import CodeBlock from '../../components/CodeBlock'

const basicAnimationCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({
  animated: true,
  animationDuration: 200, // milliseconds
})

// Subscribe to animation state changes
modal.subscribe((state) => {
  console.log('Animation state:', state.animationState)
  // 'idle' | 'entering' | 'entered' | 'exiting' | 'exited'
})`

const animationStatesCode = `// Animation state machine (animated: true):
//
// CLOSED: idle
//    |
//    v (open())
// OPENING: entering --(animationDuration)--> entered
//    |
//    v (close())
// CLOSING: exiting --(animationDuration)--> exited -> idle
//
// States:
// - idle: Modal is closed and unmounted
// - entering: Modal is opening (animation in progress)
// - entered: Modal is fully open
// - exiting: Modal is closing; still mounted so it can animate out
// - exited: Exit finished; becomes idle (and unmounted) on the next tick
//
// With animated: false, open() goes straight to 'entered'
// and close() straight to 'idle'.`

const cssAnimationCode = `/* The element is mounted already in the "entering" state, so a CSS
   transition has no previous style to start from. Use keyframe
   animations keyed on data-state instead. */
@keyframes modal-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes modal-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes modal-pop-in {
  from { opacity: 0; transform: scale(0.95) translateY(-10px); }
  to { opacity: 1; transform: none; }
}
@keyframes modal-pop-out {
  from { opacity: 1; transform: none; }
  to { opacity: 0; transform: scale(0.95) translateY(-10px); }
}

.modal-overlay[data-state="entering"] {
  animation: modal-fade-in 200ms ease-out;
}
.modal-overlay[data-state="exiting"] {
  animation: modal-fade-out 200ms ease-in forwards;
}

.modal-content[data-state="entering"] {
  animation: modal-pop-in 200ms ease-out;
}
.modal-content[data-state="exiting"] {
  animation: modal-pop-out 200ms ease-in forwards;
}

/* Still mounted for one tick after the exit animation */
.modal-overlay[data-state="exited"],
.modal-content[data-state="exited"] {
  opacity: 0;
}`

const reactAnimationCode = `import {
  Modal,
  ModalTrigger,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalClose,
} from '@oxog/modalkit/react'
import './modal.css' // the keyframe CSS from above

function AnimatedModal() {
  return (
    <Modal animated animationDuration={200}>
      <ModalTrigger asChild>
        <button>Open Modal</button>
      </ModalTrigger>
      <ModalPortal>
        {/* ModalOverlay and ModalContent render data-state */}
        <ModalOverlay className="modal-overlay" style={{ background: 'rgb(0 0 0 / 0.5)' }} />
        <ModalContainer>
          <ModalContent className="modal-content">
            <ModalTitle>Animated Modal</ModalTitle>
            <p>This modal fades and scales in and out.</p>
            <ModalClose>Close</ModalClose>
          </ModalContent>
        </ModalContainer>
      </ModalPortal>
    </Modal>
  )
}`

const dataAttributesCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({ animated: true })

// The portal, overlay, container and content props all carry data-state
// (the React components render it for you):
//   data-state="idle"      closed
//   data-state="entering"  opening animation
//   data-state="entered"   fully open
//   data-state="exiting"   closing animation
//   data-state="exited"    exit finished, about to unmount

modal.open()
console.log(modal.getContentProps()['data-state']) // 'entering'
console.log(modal.getOverlayProps()['data-state']) // 'entering'`

const slideAnimationCode = `/* Slide up from the bottom */
@keyframes slide-up-in { from { transform: translateY(100%); opacity: 0; } }
@keyframes slide-up-out { to { transform: translateY(100%); opacity: 0; } }

.modal-content[data-state="entering"] {
  animation: slide-up-in 300ms ease-out;
}
.modal-content[data-state="exiting"],
.modal-content[data-state="exited"] {
  animation: slide-up-out 300ms ease-in forwards;
}

/* Slide in from the right (drawer) */
@keyframes drawer-in { from { transform: translateX(100%); } }
@keyframes drawer-out { to { transform: translateX(100%); } }

.drawer-content[data-state="entering"] {
  animation: drawer-in 300ms ease-out;
}
.drawer-content[data-state="exiting"],
.drawer-content[data-state="exited"] {
  animation: drawer-out 300ms ease-in forwards;
}`

const callbacksCode = `import { createModal } from '@oxog/modalkit'

const modal = createModal({
  animated: true,
  animationDuration: 200,

  // Called when open() starts (before the enter animation)
  onOpen: () => {
    console.log('Modal opening')
  },

  // Called when close() starts (before the exit animation)
  onClose: () => {
    console.log('Modal closing')
  },

  // type is 'enter' or 'exit'
  onAnimationStart: (type) => {
    console.log('animation started:', type)
  },

  // Called after animationDuration ms
  onAnimationEnd: (type) => {
    if (type === 'enter') console.log('Modal fully opened')
    if (type === 'exit') console.log('Modal fully closed')
  },
})`

const disableAnimationCode = `import { createModal } from '@oxog/modalkit'

// Disable animations for specific scenarios
const modal = createModal({
  animated: false,
})

// Or conditionally based on user preference
const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches

const modal2 = createModal({
  animated: !prefersReducedMotion,
})`

export default function Animation() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="prose-custom">
        <h1>Animation</h1>
        <p>
          ModalKit does not animate anything itself. With{' '}
          <code>animated: true</code> it keeps the modal mounted for{' '}
          <code>animationDuration</code> ms while opening and closing and
          exposes the phase as <code>data-state</code>, so you can animate
          it with CSS or any animation library.
        </p>

        <h2>Basic Setup</h2>
        <p>
          Enable animations by setting the <code>animated</code> option:
        </p>
        <CodeBlock code={basicAnimationCode} language="typescript" filename="animation.ts" />

        <h2>Animation States</h2>
        <p>
          ModalKit uses a state machine to track animation progress:
        </p>
        <CodeBlock code={animationStatesCode} language="typescript" />

        <h2>CSS Animations</h2>
        <p>
          Use CSS keyframe animations with the <code>data-state</code>{' '}
          attribute:
        </p>
        <CodeBlock code={cssAnimationCode} language="css" filename="modal.css" />

        <h2>Data Attributes</h2>
        <p>
          ModalKit automatically adds <code>data-state</code> attributes to
          elements for CSS targeting:
        </p>
        <CodeBlock code={dataAttributesCode} language="typescript" />

        <h2>React Example</h2>
        <p>
          Complete React example using the CSS above:
        </p>
        <CodeBlock code={reactAnimationCode} language="tsx" filename="AnimatedModal.tsx" />

        <h2>Animation Variants</h2>

        <h3>Slide Animations</h3>
        <p>
          Create slide-in effects for modals and drawers:
        </p>
        <CodeBlock code={slideAnimationCode} language="css" filename="slide.css" />

        <h2>Animation Callbacks</h2>
        <p>
          Listen to animation lifecycle events:
        </p>
        <CodeBlock code={callbacksCode} language="typescript" />

        <h2>Reduced Motion</h2>
        <p>
          Respect user preferences for reduced motion:
        </p>
        <CodeBlock code={disableAnimationCode} language="typescript" />

        <h2>Animation Tips</h2>
        <ul>
          <li>
            <strong>Keep animations short:</strong> 150-300ms is ideal for
            modals
          </li>
          <li>
            <strong>Use easing:</strong> <code>ease-out</code> for opening,{' '}
            <code>ease-in</code> for closing
          </li>
          <li>
            <strong>Animate transform and opacity:</strong> These properties
            are GPU-accelerated
          </li>
          <li>
            <strong>Sync duration:</strong> Match the CSS animation duration
            with the <code>animationDuration</code> option
          </li>
          <li>
            <strong>Test on mobile:</strong> Ensure animations are smooth on
            lower-powered devices
          </li>
        </ul>

        <h2>Performance</h2>
        <ul>
          <li>
            Use <code>transform</code> and <code>opacity</code> for animations
            (GPU-accelerated)
          </li>
          <li>
            Avoid animating <code>width</code>, <code>height</code>, or{' '}
            <code>top</code>/<code>left</code>
          </li>
          <li>
            Use <code>will-change: transform, opacity</code> sparingly
          </li>
          <li>
            Consider disabling animations for users who prefer reduced motion
          </li>
        </ul>
      </div>
    </div>
  )
}
