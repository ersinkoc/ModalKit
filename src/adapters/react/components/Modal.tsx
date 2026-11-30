/**
 * Modal compound component for React
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { useModalInstance } from '../internal'
import type { Modal as ModalType, ModalConfig, ModalState } from '../../../types'

/**
 * Modal context value
 */
interface ModalContextValue {
  modal: ModalType
  state: ModalState
}

/**
 * Modal context
 */
const ModalComponentContext = createContext<ModalContextValue | null>(null)

/**
 * Hook to access modal context within compound components
 */
export function useModalComponentContext(): ModalContextValue {
  const context = useContext(ModalComponentContext)
  if (!context) {
    throw new Error('Modal compound components must be used within a Modal component')
  }
  return context
}

/**
 * Modal component props
 */
export interface ModalProps extends Omit<ModalConfig, 'open' | 'defaultOpen'> {
  /** Whether the modal is open (controlled) */
  open?: boolean
  /** Initial open state (uncontrolled) */
  defaultOpen?: boolean
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void
  /** Children */
  children: ReactNode
}

/**
 * Modal root component
 */
export function Modal({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  ...config
}: ModalProps): React.ReactElement {
  const { modal, state } = useModalInstance(
    { ...config, onOpenChange },
    open ?? defaultOpen
  )

  // Handle controlled mode
  useEffect(() => {
    if (open === undefined) return
    if (open && !modal.isOpen()) {
      modal.open()
    } else if (!open && modal.isOpen()) {
      modal.close()
    }
  }, [open, modal])

  const value = useMemo(() => ({ modal, state }), [modal, state])

  return (
    <ModalComponentContext.Provider value={value}>
      {children}
    </ModalComponentContext.Provider>
  )
}

export { ModalComponentContext }
