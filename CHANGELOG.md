# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- A throwing `onClose` (or `onOpen`) skipped `onOpenChange`, so a controlled `<Modal open onOpenChange>` parent
  never learned that the modal closed. Closing with Escape, the backdrop or the close button let the error escape
  from the event handler, and a throwing `onEscapeKeyDown` or `onOverlayClick` cancelled the close. Now both
  callbacks always run; `open()` / `close()` throw the first error afterwards, and errors from keys and clicks are
  logged with `console.error` under a `[ModalKit]` prefix (cancel a close with `event.preventDefault()`, as before).
- A throwing `onClose` aborted teardown: `destroy()` left a pending exit animation and the mounted state behind,
  `modalStack.closeAll()` and `ModalProvider`'s `closeAll()` left the modals below open, opening a
  `stackable: false` modal failed when another modal's `onClose` threw, `ModalProvider` kept the closed modal in
  `modals`, and unmounting `<Modal>` / `useModal()` / `ModalProvider` turned the error into an unhandled
  rejection. Teardown now completes, then the first error is thrown (or logged when nobody can catch it).
- A throwing `onAnimationEnd` left a closed modal at `'exited'` and mounted for good, and a throwing
  `onAnimationStart` left an opened modal `'entering'` (and `isAnimating()`) for good. The animation now completes;
  the error is thrown by `open()` / `close()` or, from the animation timer, logged with the `[ModalKit]` prefix.
- Errors thrown by `modalStack.on()` listeners and `modal.subscribe()` callbacks are logged with the `[ModalKit]`
  prefix (they were logged without the package name).

## [1.3.4] - 2026-12-04

### Fixed

- An option given as `undefined` turned its default off: `createModal()`, `setConfig()` and the
  React `<Modal>` / `useModal()` copied the `undefined` over the default, and `trapFocus`,
  `autoFocus`, `restoreFocus`, `preventScroll` and `closeOnOverlayClick` were then read as `false`.
  A wrapper component that forwards its optional props
  (`<Modal preventScroll={props.preventScroll}>`) lost the scroll lock, the focus trap, focus
  return and backdrop dismissal. `undefined` now means the default, as when the option is left out;
  pass `false` to turn an option off.

## [1.3.3] - 2026-12-03

### Fixed

- An Escape that cancels an IME composition (Japanese, Chinese, Korean input) no longer closes
  the modal or deactivates the focus trap.
- `prompt()` and `<PromptDialog>`: the Enter key that commits an IME composition
  (Japanese, Chinese, Korean input) no longer submits the prompt with the
  half-composed text. Enter submits once the composition has ended.

## [1.3.2] - 2026-12-02

### Documentation

- README examples are run by the test suite (`tests/readme/readme-examples.test.tsx`),
  which fails when a README example changes without the test. The React example now
  imports `useState`, and the `onOpenChange` and `modalStack.on()` callbacks use their
  argument (they compiled with unused-parameter errors under `noUnusedParameters`).

## [1.3.1] - 2026-12-02

### Fixed

- Shift+Tab out of an iframe at the start of a focus-trapped modal moved focus to
  the first tab stop of the modal (back into the iframe) instead of the last one.
  Key presses inside an iframe never reach the trap, so it only sees focus land
  outside; focus that went backwards (to an element before the modal) now wraps to
  the end of the modal.
- Pressing the backdrop of a modal that stays open (`closeOnOverlayClick: false`, or
  `onOverlayClick` calling `preventDefault()`) moved focus to the page, after which
  Escape no longer closed the modal. The press on the backdrop of the top-most
  focus-trapped modal no longer moves focus; the click is still delivered.
- A press that started on the backdrop and was released inside the content (for
  example a text selection dragged into the dialog) closed the modal: the browser
  fires that click on the backdrop container. Only a press that starts and ends on
  the backdrop closes it now.
- The scroll lock added the scrollbar width as body padding even when the page
  keeps a stable scrollbar gutter (`scrollbar-gutter: stable` on `<html>`), so the
  content shifted left by the scrollbar width while a modal was open.

### Added

- Real-browser test suite (`npm run test:browser`, Vitest browser mode with Playwright
  Chromium, run in CI by `.github/workflows/browser.yml`): focus trap with Tab and
  Shift+Tab through iframes, focus restore for nested modals closed in and out of
  order, scroll lock layout and restored styles, backdrop clicks versus text-selection
  drags, and Escape closing only the top-most modal.

## [1.3.0] - 2026-12-02

### Fixed

- Selecting text in a modal and releasing the mouse over the backdrop no longer
  closes the modal (`closeOnOverlayClick`). The browser fires that click on the
  backdrop, but the press started inside the content; such clicks are now
  ignored and do not call `onOverlayClick`. A press that starts and ends on the
  backdrop still closes it. Applies to `createModal()` props getters, the React
  components/`useModal()` and the built-in dialogs.
- Focus is returned to the page when a modal is closed while a modal opened
  from it is still open (e.g. a controlled parent set to `open={false}` with a
  nested confirmation on top). Previously the nested modal later tried to return
  focus to the button inside the closed parent, and focus was lost to
  `<body>`; it now goes where the parent would have returned it.
- `getContentProps()` no longer points `aria-describedby` at a description
  that does not exist. It is set from `ariaDescribedBy`, or to the description
  id once `getDescriptionProps()` has been called (the description is
  rendered); otherwise it is omitted. When the content props are applied before
  `getDescriptionProps()` is called (content rendered before its children), the
  content element is linked to the description when it mounts.
- Prompt dialogs (`prompt()` / `usePrompt()` and `<PromptDialog>`): the
  validation error is linked to the input (`aria-describedby`,
  `aria-invalid="true"`), so screen readers announce it. A `validate` function
  that throws no longer escapes from the click handler: its message (or
  "Invalid input") is shown as the validation error and the dialog stays open.
- `createModal()` without a DOM (server rendering) no longer adds the modal to
  the global `modalStack` when it is opened (`defaultOpen: true` or `open()`);
  it is only marked open. Stack membership, scroll lock and focus handling are
  attached on first use in the browser (when its content mounts or `open()` is
  called).

## [1.2.0] - 2026-12-02

### Fixed

- `@oxog/modalkit/react` now resolves under TypeScript `moduleResolution: "node"`
  (node10) and other tools that ignore the `exports` map: the package ships a
  `react/package.json` stub pointing at `dist/react/*`. Resolvers that read
  `exports` (Node, bundlers, TypeScript `node16`/`bundler`) are unaffected.

### Changed

- Internal tooling only: the repo follows the shared @oxog standard (ESLint 10
  with typescript-eslint type-checked rules, TypeScript 5.9, tsup 8.5, publint
  and attw in the package check, tag-triggered npm Trusted Publishing). The
  built JavaScript and type declarations are unchanged apart from minifier
  identifier names and chunk file hashes.

## [1.1.2] - 2026-12-01

### Fixed

- `<ModalTrigger asChild>` / `<ModalClose asChild>` replaced the child's own
  `onClick`, so a handler on your button never ran. The child's handler now
  runs first, and calling `event.preventDefault()` in it skips ModalKit's
  open/close. `<ModalClose asChild style={...}>` also ignored `style`; it is
  now merged with the child's style (the child's own values win). The child's
  `ref` and `className` were already kept.
- `onOverlayClick` fired twice for one click on `<ModalContainer>` inside
  `<ModalOverlay>` (the documented layout), and likewise with the `useModal`
  `getOverlayProps()` / `getContainerProps()` getters nested: both elements
  carry the overlay click handler and the click bubbled through both. Each
  click is now handled once.

## [1.1.1] - 2026-12-01

### Fixed

- `<ModalContent>` ignored a custom `id` on `<ModalTitle>` / `<ModalDescription>`
  and always pointed `aria-labelledby` / `aria-describedby` at generated ids,
  even when no title or description was rendered. It now references the
  elements that are actually rendered and omits the attribute when there is
  none (`ariaLabelledBy` / `ariaDescribedBy` / `aria-label` still win). The
  built-in `confirm` / `alert` / `prompt` dialogs and `ModalProvider`-managed
  modals no longer reference a title or message they did not render, and
  `getContentProps()` references the custom ids passed to
  `getTitleProps(id)` / `getDescriptionProps(id)`.
- `confirm({ closeOnOverlayClick: true })` did nothing: the built-in dialogs
  had no overlay click handler. An overlay click now settles the dialog as
  cancelled (`false`). `alert()` and `prompt()` accept the same option
  (resolving `undefined` / `null`); it stays off by default.
- `<button {...modal.getTriggerProps()}>` (and the other getters returned by
  `useModal`) failed to type-check because the handlers were typed with DOM
  events. The `useModal` getters now accept React events as well as DOM
  events, and callbacks such as `onOverlayClick` / `onEscapeKeyDown` receive the
  DOM event (also from the `Modal*` components, which passed React's event).
- `animated` was only read when the modal was created: `setConfig({ animated:
  true })` left the modal without animation states and switching it off left
  the modal mounted after close; toggling `<Modal animated>` after mount broke
  the same way. `animated`, `animationDuration` and the animation callbacks are
  now read at each open/close.
- The built-in dialogs set no text colour, so the prompt input text was
  unreadable on dark pages. The dialog and its input now set explicit colours.
- `<ModalClose>` always set `aria-label="Close"`, overriding visible text such
  as "Cancel" (and an `aria-label` on an `asChild` child). It now only labels
  buttons without text of their own.
- README: the `<ModalTrigger>` example wrapped a `<button>` without `asChild`,
  which renders a button inside a button.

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
