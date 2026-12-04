/**
 * Internal React helpers shared by <Modal> and useModal
 * @internal
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createModal } from '../../core/modal'
import type { Modal, ModalConfig, ModalInternal, ModalState } from '../../types'
import { reportCallbackError } from '../../utils/events'

/**
 * useLayoutEffect in the browser, useEffect during SSR (no warning)
 */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function withoutOpenState(config: ModalConfig): ModalConfig {
  const { open: _open, defaultOpen: _defaultOpen, ...rest } = config
  return rest
}

/**
 * Run `cleanup` after unmount, unless the component mounts again in the same
 * task (React StrictMode / re-shown Activity run cleanup + setup back to back).
 */
export function useDeferredUnmount(cleanup: () => void): void {
  const mounted = useRef(false)
  const cleanupRef = useRef(cleanup)
  cleanupRef.current = cleanup

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      void Promise.resolve().then(() => {
        // Nobody can catch an error here (a callback such as onClose run by
        // destroy()): it is reported
        try {
          if (!mounted.current) cleanupRef.current()
        } catch (error) {
          reportCallbackError('a modal callback', error)
        }
      })
    }
  }, [])
}

/**
 * Create a modal instance owned by a component.
 *
 * - No side effects during render: the instance is created closed and the
 *   initial open state is applied in a layout effect (SSR renders it closed,
 *   and StrictMode's double render does not leave an orphan in the stack).
 * - The latest config (including callbacks) is applied on every commit.
 * - The instance is destroyed after the component really unmounts.
 */
export function useModalInstance(
  config: ModalConfig,
  initialOpen: boolean
): { modal: Modal; state: ModalState } {
  const modalRef = useRef<ModalInternal | null>(null)
  if (!modalRef.current) {
    modalRef.current = createModal({
      ...withoutOpenState(config),
      defaultOpen: false,
    }) as ModalInternal
  }
  const modal = modalRef.current

  const [state, setState] = useState<ModalState>(() => modal.getState())
  const initialOpenRef = useRef(initialOpen)
  const initialized = useRef(false)

  // Keep the instance config (callbacks included) up to date
  useIsomorphicLayoutEffect(() => {
    modal.setConfig(withoutOpenState(config))
  })

  useIsomorphicLayoutEffect(() => {
    const unsubscribe = modal.subscribe(setState)
    if (!initialized.current) {
      initialized.current = true
      if (initialOpenRef.current) {
        modal._openSilently()
      }
    }
    // Pick up changes made before the subscription existed
    const current = modal.getState()
    setState((previous) => (sameState(previous, current) ? previous : current))
    return unsubscribe
  }, [modal])

  useDeferredUnmount(() => modal.destroy())

  return { modal, state }
}

function sameState(a: ModalState, b: ModalState): boolean {
  return (
    a.open === b.open &&
    a.animationState === b.animationState &&
    a.stackOrder === b.stackOrder &&
    a.isTopMost === b.isTopMost &&
    a.mounted === b.mounted
  )
}
