/**
 * React context for ModalKit
 */

import type React from 'react'
import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react'
import { createModal } from '../../core/modal'
import { useDeferredUnmount } from './internal'
import { callWithNativeEvent } from './events'
import type { ModalConfig, Modal } from '../../types'
import { reportCallbackError } from '../../utils/events'

/**
 * Modal instance wrapper for imperative API
 */
const MANAGED_SIZES = {
  sm: '400px',
  md: '500px',
  lg: '600px',
  xl: '800px',
  full: '100%',
} as const

interface ManagedModal {
  id: string
  modal: Modal
  content: ReactNode | ((props: { close: () => void }) => ReactNode)
  title?: string
  size?: keyof typeof MANAGED_SIZES
  config: ModalConfig
}

/**
 * Context value interface
 */
export interface ModalContextValue {
  // Registry
  modals: Map<string, ManagedModal>

  // Imperative methods
  openModal: (
    config: {
      id?: string
      content: ReactNode | ((props: { close: () => void }) => ReactNode)
      title?: string
      size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
    } & Partial<ModalConfig>
  ) => string

  closeModal: (id: string) => void
  closeAll: () => void

  // Internal: force re-render
  _forceUpdate: () => void
}

/**
 * Modal context
 */
const ModalContext = createContext<ModalContextValue | null>(null)

/**
 * Hook to access modal context
 */
export function useModalContext(): ModalContextValue {
  const context = useContext(ModalContext)
  if (!context) {
    throw new Error('useModalContext must be used within a ModalProvider')
  }
  return context
}

/**
 * Provider props
 */
export interface ModalProviderProps {
  children: ReactNode
}

/**
 * Generate unique ID
 */
let idCounter = 0
function generateModalId(): string {
  idCounter++
  return `managed-modal-${idCounter}`
}

/**
 * Modal provider component
 */
export function ModalProvider({ children }: ModalProviderProps): React.ReactElement {
  const [modals] = useState(() => new Map<string, ManagedModal>())
  const [, setUpdateCounter] = useState(0)

  const forceUpdate = useCallback(() => {
    setUpdateCounter((c) => c + 1)
  }, [])

  const openModal = useCallback(
    (
      config: {
        id?: string
        content: ReactNode | ((props: { close: () => void }) => ReactNode)
        title?: string
        size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
      } & Partial<ModalConfig>
    ): string => {
      const id = config.id ?? generateModalId()
      const { content, title, size, ...modalConfig } = config

      const modal = createModal({
        ...modalConfig,
        onClose: () => {
          try {
            modalConfig.onClose?.()
          } finally {
            modals.delete(id)
            forceUpdate()
          }
        },
      })

      modals.set(id, {
        id,
        modal,
        content,
        title,
        size,
        config: modalConfig,
      })

      modal.open()
      forceUpdate()

      return id
    },
    [modals, forceUpdate]
  )

  const closeModal = useCallback(
    (id: string) => {
      const managed = modals.get(id)
      if (managed) {
        managed.modal.close()
      }
    },
    [modals]
  )

  const closeAll = useCallback(() => {
    // Every modal closes even if an onClose throws; the first error is thrown
    const errors: unknown[] = []
    modals.forEach((managed) => {
      try {
        managed.modal.close()
      } catch (error) {
        errors.push(error)
      }
    })
    if (errors.length > 0) throw errors[0]
  }, [modals])

  // Close managed modals (stack, scroll lock, focus trap) when the provider
  // unmounts
  useDeferredUnmount(() => {
    modals.forEach((managed) => {
      try {
        managed.modal.destroy()
      } catch (error) {
        reportCallbackError('a modal callback', error)
      }
    })
    modals.clear()
  })

  const value = useMemo(
    (): ModalContextValue => ({
      modals,
      openModal,
      closeModal,
      closeAll,
      _forceUpdate: forceUpdate,
    }),
    [modals, openModal, closeModal, closeAll, forceUpdate]
  )

  // Render managed modals
  const managedModalElements: ReactNode[] = []
  modals.forEach((managed) => {
    const { id, modal, content, title, size = 'md' } = managed
    const state = modal.getState()

    if (!state.mounted) return

    const portalProps = modal.getPortalProps()
    const overlayProps = modal.getOverlayProps()
    const containerProps = modal.getContainerProps()
    const contentProps = modal.getContentProps()

    const renderedContent =
      typeof content === 'function' ? content({ close: () => modal.close() }) : content

    managedModalElements.push(
      <div
        key={id}
        data-modalkit-portal={portalProps['data-modalkit-portal']}
        data-state={portalProps['data-state']}
      >
        <div
          ref={overlayProps.ref}
          data-modalkit-overlay=""
          data-state={overlayProps['data-state']}
          style={{
            ...overlayProps.style,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          }}
          onClick={(e) => callWithNativeEvent(overlayProps.onClick, e)}
        >
          <div
            ref={containerProps.ref}
            data-modalkit-container=""
            data-state={containerProps['data-state']}
            style={containerProps.style}
            onClick={(e) => callWithNativeEvent(containerProps.onClick, e)}
          >
            <div
              ref={contentProps.ref}
              role={contentProps.role}
              aria-modal={contentProps['aria-modal']}
              aria-label={contentProps['aria-label']}
              aria-labelledby={
                title || modal.getConfig().ariaLabelledBy
                  ? contentProps['aria-labelledby']
                  : undefined
              }
              aria-describedby={modal.getConfig().ariaDescribedBy}
              data-modalkit-content=""
              data-state={contentProps['data-state']}
              tabIndex={contentProps.tabIndex}
              onKeyDown={(e) => callWithNativeEvent(contentProps.onKeyDown, e)}
              style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '24px',
                maxWidth: MANAGED_SIZES[size],
                width: '100%',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              }}
            >
              {title && (
                <h2 {...modal.getTitleProps()} style={{ margin: '0 0 8px 0', fontSize: '18px' }}>
                  {title}
                </h2>
              )}
              {renderedContent}
            </div>
          </div>
        </div>
      </div>
    )
  })

  return (
    <ModalContext.Provider value={value}>
      {children}
      {managedModalElements}
    </ModalContext.Provider>
  )
}

export { ModalContext }
