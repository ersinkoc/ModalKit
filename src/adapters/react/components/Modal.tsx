/**
 * Modal compound component for React
 */

import type React from 'react'
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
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
  /** id of the rendered ModalTitle (null when none is rendered) */
  titleId?: string | null
  /** id of the rendered ModalDescription (null when none is rendered) */
  descriptionId?: string | null
  /** @internal ModalTitle / ModalDescription register their ids here */
  registerLabel?: (kind: 'title' | 'description', id: string) => () => void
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

  // Ids of the ModalTitle / ModalDescription actually rendered, so that
  // ModalContent references them (and nothing when they are absent)
  const [titleId, setTitleId] = useState<string | null>(null)
  const [descriptionId, setDescriptionId] = useState<string | null>(null)
  const registerLabel = useCallback((kind: 'title' | 'description', id: string) => {
    const set = kind === 'title' ? setTitleId : setDescriptionId
    set(id)
    return () => set((current) => (current === id ? null : current))
  }, [])

  const value = useMemo(
    () => ({ modal, state, titleId, descriptionId, registerLabel }),
    [modal, state, titleId, descriptionId, registerLabel]
  )

  return (
    <ModalComponentContext.Provider value={value}>
      {children}
    </ModalComponentContext.Provider>
  )
}

export { ModalComponentContext }
