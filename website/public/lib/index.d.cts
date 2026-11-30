import { M as ModalConfig, a as Modal, b as ModalStack, c as ModalInternal, F as FocusTrapConfig, d as FocusTrap, S as ScrollLock, C as ConfirmOptions, e as ConfirmOptionsAdvanced, A as AlertOptions, P as PromptOptions } from './types-BWpkNYoJ.cjs';
export { g as AnimationState, f as AnimationType, l as CloseButtonProps, o as ConfirmButton, j as ContainerProps, k as ContentProps, D as DescriptionProps, h as ModalState, O as OverlayProps, i as PortalProps, n as StackEvent, T as TitleProps, m as TriggerProps } from './types-BWpkNYoJ.cjs';

/**
 * Main modal factory for ModalKit
 */

/**
 * Create a new modal instance
 */
declare function createModal(userConfig?: ModalConfig): Modal;

/**
 * Modal stack management for ModalKit
 */

/**
 * Global modal stack singleton
 */
declare const modalStack: ModalStack & {
    push: (modal: ModalInternal) => void;
    remove: (modal: ModalInternal) => void;
};

/**
 * Focus trap implementation for ModalKit
 */

/**
 * Create a focus trap instance
 */
declare function createFocusTrap(config: FocusTrapConfig): FocusTrap;

/**
 * Scroll lock implementation for ModalKit
 */

/**
 * Scroll lock singleton
 */
declare const scrollLock: ScrollLock;

/**
 * Confirm dialog implementation
 */

/**
 * Show a confirm dialog
 */
declare function confirm(message: string): Promise<boolean>;
declare function confirm(options: ConfirmOptions): Promise<boolean>;
declare function confirm(options: ConfirmOptionsAdvanced): Promise<string | boolean>;

/**
 * Alert dialog implementation
 */

/**
 * Show an alert dialog
 */
declare function alert(message: string): Promise<void>;
declare function alert(options: AlertOptions): Promise<void>;

/**
 * Prompt dialog implementation
 */

/**
 * Show a prompt dialog
 */
declare function prompt(message: string): Promise<string | null>;
declare function prompt(options: PromptOptions): Promise<string | null>;

export { AlertOptions, ConfirmOptions, ConfirmOptionsAdvanced, FocusTrap, FocusTrapConfig, Modal, ModalConfig, ModalStack, PromptOptions, ScrollLock, alert, confirm, createFocusTrap, createModal, modalStack, prompt, scrollLock };
