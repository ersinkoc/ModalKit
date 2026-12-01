import React, { ReactNode, ReactElement, CSSProperties } from 'react';
import { a as Modal$1, M as ModalConfig, g as AnimationState, m as TriggerProps, O as OverlayProps, j as ContainerProps, k as ContentProps, T as TitleProps, D as DescriptionProps, l as CloseButtonProps, C as ConfirmOptions, e as ConfirmOptionsAdvanced, A as AlertOptions, P as PromptOptions, h as ModalState } from '../types-BHvx7SJl.cjs';
export { f as AnimationType, o as ConfirmButton } from '../types-BHvx7SJl.cjs';

/**
 * React context for ModalKit
 */

/**
 * Modal instance wrapper for imperative API
 */
declare const MANAGED_SIZES: {
    readonly sm: "400px";
    readonly md: "500px";
    readonly lg: "600px";
    readonly xl: "800px";
    readonly full: "100%";
};
interface ManagedModal {
    id: string;
    modal: Modal$1;
    content: ReactNode | ((props: {
        close: () => void;
    }) => ReactNode);
    title?: string;
    size?: keyof typeof MANAGED_SIZES;
    config: ModalConfig;
}
/**
 * Context value interface
 */
interface ModalContextValue$1 {
    modals: Map<string, ManagedModal>;
    openModal: (config: {
        id?: string;
        content: ReactNode | ((props: {
            close: () => void;
        }) => ReactNode);
        title?: string;
        size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
    } & Partial<ModalConfig>) => string;
    closeModal: (id: string) => void;
    closeAll: () => void;
    _forceUpdate: () => void;
}
/**
 * Hook to access modal context
 */
declare function useModalContext(): ModalContextValue$1;
/**
 * Provider props
 */
interface ModalProviderProps {
    children: ReactNode;
}
/**
 * Modal provider component
 */
declare function ModalProvider({ children }: ModalProviderProps): React.ReactElement;

/**
 * useModal hook for React
 */

/** A React mouse event or a DOM MouseEvent */
type ModalMouseEvent = React.MouseEvent<Element> | MouseEvent;
/** A React keyboard event or a DOM KeyboardEvent */
type ModalKeyboardEvent = React.KeyboardEvent<Element> | KeyboardEvent;
/** getTriggerProps() from useModal: spreads onto a React element */
interface UseModalTriggerProps extends Omit<TriggerProps, 'onClick'> {
    onClick: (event: ModalMouseEvent) => void;
}
/** getOverlayProps() from useModal: spreads onto a React element */
interface UseModalOverlayProps extends Omit<OverlayProps, 'onClick'> {
    onClick: (event: ModalMouseEvent) => void;
}
/** getContainerProps() from useModal: spreads onto a React element */
interface UseModalContainerProps extends Omit<ContainerProps, 'onClick'> {
    onClick: (event: ModalMouseEvent) => void;
}
/** getContentProps() from useModal: spreads onto a React element */
interface UseModalContentProps extends Omit<ContentProps, 'onKeyDown'> {
    onKeyDown: (event: ModalKeyboardEvent) => void;
}
/** getCloseButtonProps() from useModal: spreads onto a React element */
interface UseModalCloseButtonProps extends Omit<CloseButtonProps, 'onClick'> {
    onClick: (event: ModalMouseEvent) => void;
}
/**
 * Return type for useModal hook
 */
interface UseModalReturn {
    isOpen: boolean;
    animationState: AnimationState;
    stackOrder: number;
    isTopMost: boolean;
    open: () => void;
    close: () => void;
    toggle: () => void;
    focusFirst: () => void;
    focusLast: () => void;
    getTriggerProps: () => UseModalTriggerProps;
    getOverlayProps: () => UseModalOverlayProps;
    getContainerProps: () => UseModalContainerProps;
    getContentProps: () => UseModalContentProps;
    getTitleProps: (id?: string) => TitleProps;
    getDescriptionProps: (id?: string) => DescriptionProps;
    getCloseButtonProps: () => UseModalCloseButtonProps;
    modal: Modal$1;
}
/**
 * Hook to create and manage a modal
 */
declare function useModal(config?: ModalConfig): UseModalReturn;

/**
 * useConfirm hook for React
 */

/**
 * Hook to show confirm dialogs
 */
declare function useConfirm(): (messageOrOptions: string | ConfirmOptions | ConfirmOptionsAdvanced) => Promise<boolean | string>;

/**
 * useAlert hook for React
 */

/**
 * Hook to show alert dialogs
 */
declare function useAlert(): (messageOrOptions: string | AlertOptions) => Promise<void>;

/**
 * usePrompt hook for React
 */

/**
 * Hook to show prompt dialogs
 */
declare function usePrompt(): (messageOrOptions: string | PromptOptions) => Promise<string | null>;

/**
 * Modal compound component for React
 */

/**
 * Modal context value
 */
interface ModalContextValue {
    modal: Modal$1;
    state: ModalState;
    /** id of the rendered ModalTitle (null when none is rendered) */
    titleId?: string | null;
    /** id of the rendered ModalDescription (null when none is rendered) */
    descriptionId?: string | null;
    /** @internal ModalTitle / ModalDescription register their ids here */
    registerLabel?: (kind: 'title' | 'description', id: string) => () => void;
}
/**
 * Hook to access modal context within compound components
 */
declare function useModalComponentContext(): ModalContextValue;
/**
 * Modal component props
 */
interface ModalProps extends Omit<ModalConfig, 'open' | 'defaultOpen'> {
    /** Whether the modal is open (controlled) */
    open?: boolean;
    /** Initial open state (uncontrolled) */
    defaultOpen?: boolean;
    /** Callback when open state changes */
    onOpenChange?: (open: boolean) => void;
    /** Children */
    children: ReactNode;
}
/**
 * Modal root component
 */
declare function Modal({ open, defaultOpen, onOpenChange, children, ...config }: ModalProps): React.ReactElement;

/**
 * ModalTrigger component
 */

/**
 * ModalTrigger props
 */
interface ModalTriggerProps {
    /** Render as child element instead of button */
    asChild?: boolean;
    /** Children */
    children: React.ReactNode;
    /** Additional class name */
    className?: string;
}
/**
 * Modal trigger button component
 */
declare function ModalTrigger({ asChild, children, className, }: ModalTriggerProps): ReactElement;

/**
 * ModalPortal component
 */

/**
 * ModalPortal props
 */
interface ModalPortalProps {
    /** Container element for portal */
    container?: HTMLElement;
    /** Children */
    children: ReactNode;
}
/**
 * Modal portal component - renders children in a portal
 */
declare function ModalPortal({ container, children, }: ModalPortalProps): ReactElement | null;

/**
 * ModalOverlay component
 */

/**
 * ModalOverlay props
 */
interface ModalOverlayProps {
    /** Children */
    children?: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal overlay/backdrop component
 */
declare const ModalOverlay: React.ForwardRefExoticComponent<ModalOverlayProps & React.RefAttributes<HTMLDivElement>>;

/**
 * ModalContainer component
 */

/**
 * Position options
 */
type ModalPosition = 'center' | 'top';
/**
 * ModalContainer props
 */
interface ModalContainerProps {
    /** Position of modal content */
    position?: ModalPosition;
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal container component - handles positioning
 */
declare const ModalContainer: React.ForwardRefExoticComponent<ModalContainerProps & React.RefAttributes<HTMLDivElement>>;

/**
 * ModalContent component
 */

/**
 * Size options
 */
type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
/**
 * ModalContent props
 */
interface ModalContentProps {
    /** Size of the modal */
    size?: ModalSize;
    /** ARIA role override */
    role?: 'dialog' | 'alertdialog';
    /** Custom aria-label */
    'aria-label'?: string;
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal content component - the actual modal box
 */
declare const ModalContent: React.ForwardRefExoticComponent<ModalContentProps & React.RefAttributes<HTMLDivElement>>;

/**
 * ModalHeader component
 */

/**
 * ModalHeader props
 */
interface ModalHeaderProps {
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal header component - contains title and close button
 */
declare function ModalHeader({ children, className, style, }: ModalHeaderProps): ReactElement;

/**
 * ModalTitle component
 */

/**
 * ModalTitle props
 */
interface ModalTitleProps {
    /** Custom ID */
    id?: string;
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal title component
 */
declare function ModalTitle({ id, children, className, style, }: ModalTitleProps): ReactElement;

/**
 * ModalDescription component
 */

/**
 * ModalDescription props
 */
interface ModalDescriptionProps {
    /** Custom ID */
    id?: string;
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal description component
 */
declare function ModalDescription({ id, children, className, style, }: ModalDescriptionProps): ReactElement;

/**
 * ModalBody component
 */

/**
 * ModalBody props
 */
interface ModalBodyProps {
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal body component - main content area
 */
declare function ModalBody({ children, className, style, }: ModalBodyProps): ReactElement;

/**
 * ModalFooter component
 */

/**
 * ModalFooter props
 */
interface ModalFooterProps {
    /** Children */
    children: ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal footer component - contains action buttons
 */
declare function ModalFooter({ children, className, style, }: ModalFooterProps): ReactElement;

/**
 * ModalClose component
 */

/**
 * ModalClose props
 */
interface ModalCloseProps {
    /** Render as child element instead of button */
    asChild?: boolean;
    /** Custom aria-label */
    'aria-label'?: string;
    /** Children */
    children?: React.ReactNode;
    /** Additional class name */
    className?: string;
    /** Additional styles */
    style?: CSSProperties;
}
/**
 * Modal close button component.
 *
 * aria-label="Close" is only added when the button has no text of its own
 * (an icon button); a visible label such as "Cancel" stays the accessible name.
 */
declare function ModalClose({ asChild, 'aria-label': ariaLabel, children, className, style, }: ModalCloseProps): ReactElement;

/**
 * ConfirmDialog component
 */

/**
 * Variant types
 */
type ConfirmDialogVariant = 'default' | 'danger' | 'warning';
/**
 * ConfirmDialog props
 */
interface ConfirmDialogProps {
    /** Whether the dialog is open */
    open: boolean;
    /** Callback when open state changes */
    onOpenChange: (open: boolean) => void;
    /** Dialog title */
    title?: string;
    /** Dialog description/message */
    description: string;
    /** Confirm button text */
    confirmText?: string;
    /** Cancel button text */
    cancelText?: string;
    /** Visual variant */
    variant?: ConfirmDialogVariant;
    /** Called when confirm is clicked */
    onConfirm: () => void;
    /** Called when cancel is clicked */
    onCancel?: () => void;
    /** Additional class name for content */
    className?: string;
    /** Additional styles for content */
    style?: CSSProperties;
}
/**
 * Pre-built confirm dialog component
 */
declare function ConfirmDialog({ open, onOpenChange, title, description, confirmText, cancelText, variant, onConfirm, onCancel, className, style, }: ConfirmDialogProps): ReactElement;

/**
 * AlertDialog component
 */

/**
 * Variant types
 */
type AlertDialogVariant = 'default' | 'success' | 'warning' | 'error' | 'info';
/**
 * AlertDialog props
 */
interface AlertDialogProps {
    /** Whether the dialog is open */
    open: boolean;
    /** Callback when open state changes */
    onOpenChange: (open: boolean) => void;
    /** Dialog title */
    title?: string;
    /** Dialog description/message */
    description: string;
    /** Confirm button text */
    confirmText?: string;
    /** Visual variant */
    variant?: AlertDialogVariant;
    /** Called when confirm is clicked */
    onConfirm: () => void;
    /** Additional class name for content */
    className?: string;
    /** Additional styles for content */
    style?: CSSProperties;
}
/**
 * Pre-built alert dialog component
 */
declare function AlertDialog({ open, onOpenChange, title, description, confirmText, variant, onConfirm, className, style, }: AlertDialogProps): ReactElement;

/**
 * PromptDialog component
 */

/**
 * PromptDialog props
 */
interface PromptDialogProps {
    /** Whether the dialog is open */
    open: boolean;
    /** Callback when open state changes */
    onOpenChange: (open: boolean) => void;
    /** Dialog title */
    title?: string;
    /** Dialog description/message */
    description?: string;
    /** Input placeholder */
    placeholder?: string;
    /** Default input value */
    defaultValue?: string;
    /** Confirm button text */
    confirmText?: string;
    /** Cancel button text */
    cancelText?: string;
    /** Input type */
    type?: 'text' | 'password' | 'email' | 'number' | 'tel' | 'url';
    /** Validation function */
    validate?: (value: string) => boolean | string;
    /** Whether input is required */
    required?: boolean;
    /** Minimum input length */
    minLength?: number;
    /** Maximum input length */
    maxLength?: number;
    /** Called when confirm is clicked with the input value */
    onConfirm: (value: string) => void;
    /** Called when cancel is clicked */
    onCancel?: () => void;
    /** Additional class name for content */
    className?: string;
    /** Additional styles for content */
    style?: CSSProperties;
}
/**
 * Pre-built prompt dialog component
 */
declare function PromptDialog({ open, onOpenChange, title, description, placeholder, defaultValue, confirmText, cancelText, type, validate, required, minLength, maxLength, onConfirm, onCancel, className, style, }: PromptDialogProps): ReactElement;

/**
 * Imperative modals API for React
 *
 * Note: This requires the ModalProvider to be mounted in the app.
 * For standalone usage without React context, use the core
 * confirm(), alert(), prompt() functions from '@oxog/modalkit'.
 */

/**
 * Show a confirm dialog
 */
declare function confirm(message: string): Promise<boolean>;
declare function confirm(options: ConfirmOptions): Promise<boolean>;
declare function confirm(options: ConfirmOptionsAdvanced): Promise<string | boolean>;
/**
 * Show an alert dialog
 */
declare function alert(message: string): Promise<void>;
declare function alert(options: AlertOptions): Promise<void>;
/**
 * Show a prompt dialog
 */
declare function prompt(message: string): Promise<string | null>;
declare function prompt(options: PromptOptions): Promise<string | null>;
/**
 * Imperative modals API
 *
 * These functions use the core implementation and work without React context.
 * They render dialogs directly to the DOM.
 */
declare const modals: {
    confirm: typeof confirm;
    alert: typeof alert;
    prompt: typeof prompt;
};

export { AlertDialog, type AlertDialogProps, type AlertDialogVariant, AlertOptions, AnimationState, ConfirmDialog, type ConfirmDialogProps, type ConfirmDialogVariant, ConfirmOptions, ConfirmOptionsAdvanced, Modal, ModalBody, type ModalBodyProps, ModalClose, type ModalCloseProps, ModalConfig, ModalContainer, type ModalContainerProps, ModalContent, type ModalContentProps, type ModalContextValue$1 as ModalContextValue, ModalDescription, type ModalDescriptionProps, ModalFooter, type ModalFooterProps, ModalHeader, type ModalHeaderProps, type ModalKeyboardEvent, type ModalMouseEvent, ModalOverlay, type ModalOverlayProps, ModalPortal, type ModalPortalProps, type ModalPosition, type ModalProps, ModalProvider, type ModalProviderProps, type ModalSize, ModalState, ModalTitle, type ModalTitleProps, ModalTrigger, type ModalTriggerProps, PromptDialog, type PromptDialogProps, PromptOptions, type UseModalCloseButtonProps, type UseModalContainerProps, type UseModalContentProps, type UseModalOverlayProps, type UseModalReturn, type UseModalTriggerProps, modals, useAlert, useConfirm, useModal, useModalComponentContext, useModalContext, usePrompt };
