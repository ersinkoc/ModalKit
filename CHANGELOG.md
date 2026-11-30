# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-11-30

### Fixed

- Clicking the overlay did not close a modal while its focus trap was active
  (the default): the trap swallowed every click outside the content, so
  `closeOnOverlayClick` never fired.
- Stacked modals fought over focus: every open modal kept its trap active, so
  Tab inside the top-most modal was pulled back into the modal below (and
  clicks inside the top modal were blocked). Only the top-most trap is now
  active; the one below resumes when it closes.
- Focus restoration used one global slot: after closing stacked modals the
  first modal no longer returned focus to its opener. Each modal (and trap)
  now restores its own opener. `restoreFocus: false` was ignored whenever
  `trapFocus` was on; it is now honoured.
- `autoFocus: false` disabled the focus trap entirely; the trap is now
  active and focus moves to the dialog container instead of the first
  control. With `trapFocus: false`, `autoFocus` now focuses
  `initialFocusRef` / the first control as documented.
- Closing a modal before the next animation frame left a focus trap active
  on the closed modal, stealing focus from the page.
- Tab stops: links/buttons with a negative `tabindex`, disabled controls
  with `tabindex="0"`, controls in a disabled `<fieldset>`, and elements
  inside `inert` or `hidden` subtrees were treated as tab stops (breaking
  the Tab wrap); `contenteditable=""` and iframes were missed. Focus inside
  a shadow root hosted in the dialog was treated as outside. Shift+Tab from
  the focused dialog container now goes to the last control.
- A `defaultOpen` (or initially `open`) modal did not lock scroll but its
  close released another modal's lock, unlocking the page under a still-open
  modal. Changing `preventScroll` while open could leak the lock forever.
  Each modal now releases only its own lock.
- iOS scroll lock overwrote the body's inline `position`/`top`/`left`/`width`
  and reset them to empty strings; the original values are now restored.
- `setConfig({ closeOnEscape, onEscapeKeyDown })` had no effect.
- `stackable` and `closeOnStackedOpen` were accepted but ignored; they now
  work (`stackable: false` closes other modals when this one opens,
  `closeOnStackedOpen: true` closes this modal when another opens).
- `destroy()` during an exit animation left the state `mounted`/`exiting`.
- Packaging: `@oxog/modalkit/react` bundled its own copy of the core, so the
  React adapter and the core entry had separate modal stacks, scroll-lock
  counters and traps (`modalStack` did not see React modals; two locks
  could unlock each other). Both entries now share one core chunk.
- React: under StrictMode a `defaultOpen`/`open` `<Modal>` or `useModal` was
  destroyed by the simulated unmount (core closed, `onOpenChange(false)`
  called) while the UI still showed it open. Instances are now created
  without render-phase side effects and destroyed only after a real unmount.
- React: an initially open `<Modal>` threw `document is not defined` during
  server rendering; it now renders closed on the server.
- React: callback props (e.g. `onOpenChange`, `onClose`) changed after the
  first render were ignored (stale closures); the latest props are applied
  on every commit.
- React: `disablePortal` was ignored by `<ModalPortal>`; `ModalProvider`
  ignored `openModal({ title, size })` and left scroll locked / modals in the
  stack when it unmounted with modals open.
- `PromptDialog` did not select its default value when reopened.
- Core functions no longer touch `document` when there is no DOM (SSR).

### Added

- `FocusTrapConfig.returnFocusOnDeactivate` (default `true`) and
  `initialFocus: false` (keep focus where it is when already inside).
- `@types/react` is declared as an optional peer dependency.

### Changed

- Closing a lower modal while another modal holds focus no longer moves
  focus out of the top modal.
- On React unmount, an open modal is destroyed (and `onClose`/`onOpenChange`
  called) in a microtask after unmount instead of synchronously.
- React modals with `defaultOpen`/`open` now open in a layout effect after
  mount rather than during the first render (no visible difference in the
  browser; server output renders them closed).
- `exports` now includes `./package.json`; the build emits shared chunks
  (`dist/chunk-*`). Bundle-size claim corrected (~7 KB min+gzip core).
- Tooling: ESLint (src + tests), typed tests, enforced coverage thresholds,
  packed-archive checks (`npm run test:package`), CI on Node 18-24, and a
  manual npm trusted-publishing workflow.

## [1.0.0] - 2025-12-31

### Added

- Initial release of ModalKit
- Core modal functionality with `createModal()` factory
- Modal stack management with `modalStack`
- Focus trap with `createFocusTrap()`
- Scroll lock with `scrollLock`
- Confirm dialog with `confirm()`
- Alert dialog with `alert()`
- Prompt dialog with `prompt()`
- Animation support with enter/exit states
- Full keyboard navigation (Escape, Tab, Shift+Tab)
- Complete WAI-ARIA accessibility
- Portal rendering to document body
- React adapter with hooks:
  - `useModal`
  - `useConfirm`
  - `useAlert`
  - `usePrompt`
- React components:
  - `Modal`, `ModalTrigger`, `ModalPortal`
  - `ModalOverlay`, `ModalContainer`, `ModalContent`
  - `ModalHeader`, `ModalTitle`, `ModalDescription`
  - `ModalBody`, `ModalFooter`, `ModalClose`
  - `ConfirmDialog`, `AlertDialog`, `PromptDialog`
- React imperative API with `modals`
- TypeScript strict mode support
- Zero runtime dependencies
- < 3KB minified + gzipped bundle size

### Technical

- ESM and CJS dual module exports
- Full TypeScript type definitions
- 100% test coverage with Vitest
- Tree-shakeable exports
