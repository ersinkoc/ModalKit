/**
 * useModal hook for React
 */

import { useEffect, useRef, useMemo, useCallback } from 'react'
import { useModalInstance } from '../internal'
import type {
  Modal,
  ModalConfig,
  AnimationState,
  TriggerProps,
  OverlayProps,
  ContainerProps,
  ContentProps,
  TitleProps,
  DescriptionProps,
  CloseButtonProps,
} from '../../../types'

/**
 * Return type for useModal hook
 */
export interface UseModalReturn {
  // State
  isOpen: boolean
  animationState: AnimationState
  stackOrder: number
  isTopMost: boolean

  // Actions
  open: () => void
  close: () => void
  toggle: () => void

  // Focus
  focusFirst: () => void
  focusLast: () => void

  // Props getters
  getTriggerProps: () => TriggerProps
  getOverlayProps: () => OverlayProps
  getContainerProps: () => ContainerProps
  getContentProps: () => ContentProps
  getTitleProps: (id?: string) => TitleProps
  getDescriptionProps: (id?: string) => DescriptionProps
  getCloseButtonProps: () => CloseButtonProps

  // Modal instance (for advanced usage)
  modal: Modal
}

/**
 * Hook to create and manage a modal
 */
export function useModal(config?: ModalConfig): UseModalReturn {
  const { modal, state } = useModalInstance(
    config ?? {},
    config?.open ?? config?.defaultOpen ?? false
  )
  const modalRef = useRef<Modal>(modal)
  modalRef.current = modal

  // Handle controlled mode
  useEffect(() => {
    if (config?.open === undefined) return
    if (config.open && !modal.isOpen()) {
      modal.open()
    } else if (!config.open && modal.isOpen()) {
      modal.close()
    }
  }, [config?.open, modal])

  // Memoize methods
  const open = useCallback(() => modalRef.current?.open(), [])
  const close = useCallback(() => modalRef.current?.close(), [])
  const toggle = useCallback(() => modalRef.current?.toggle(), [])
  const focusFirst = useCallback(() => modalRef.current?.focusFirst(), [])
  const focusLast = useCallback(() => modalRef.current?.focusLast(), [])

  // Props getters
  const getTriggerProps = useCallback(
    () => modalRef.current!.getTriggerProps(),
    []
  )
  const getOverlayProps = useCallback(
    () => modalRef.current!.getOverlayProps(),
    []
  )
  const getContainerProps = useCallback(
    () => modalRef.current!.getContainerProps(),
    []
  )
  const getContentProps = useCallback(
    () => modalRef.current!.getContentProps(),
    []
  )
  const getTitleProps = useCallback(
    (id?: string) => modalRef.current!.getTitleProps(id),
    []
  )
  const getDescriptionProps = useCallback(
    (id?: string) => modalRef.current!.getDescriptionProps(id),
    []
  )
  const getCloseButtonProps = useCallback(
    () => modalRef.current!.getCloseButtonProps(),
    []
  )

  return useMemo(
    () => ({
      isOpen: state.open,
      animationState: state.animationState,
      stackOrder: state.stackOrder,
      isTopMost: state.isTopMost,
      open,
      close,
      toggle,
      focusFirst,
      focusLast,
      getTriggerProps,
      getOverlayProps,
      getContainerProps,
      getContentProps,
      getTitleProps,
      getDescriptionProps,
      getCloseButtonProps,
      modal,
    }),
    [
      state,
      modal,
      open,
      close,
      toggle,
      focusFirst,
      focusLast,
      getTriggerProps,
      getOverlayProps,
      getContainerProps,
      getContentProps,
      getTitleProps,
      getDescriptionProps,
      getCloseButtonProps,
    ]
  )
}
