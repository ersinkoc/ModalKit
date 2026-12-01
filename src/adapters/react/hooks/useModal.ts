/**
 * useModal hook for React
 */

import { useEffect, useRef, useMemo, useCallback } from 'react'
import type React from 'react'
import { useModalInstance } from '../internal'
import { callWithNativeEvent } from '../events'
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

/** A React mouse event or a DOM MouseEvent */
export type ModalMouseEvent = React.MouseEvent<Element> | MouseEvent
/** A React keyboard event or a DOM KeyboardEvent */
export type ModalKeyboardEvent = React.KeyboardEvent<Element> | KeyboardEvent

/** getTriggerProps() from useModal: spreads onto a React element */
export interface UseModalTriggerProps extends Omit<TriggerProps, 'onClick'> {
  onClick: (event: ModalMouseEvent) => void
}
/** getOverlayProps() from useModal: spreads onto a React element */
export interface UseModalOverlayProps extends Omit<OverlayProps, 'onClick'> {
  onClick: (event: ModalMouseEvent) => void
}
/** getContainerProps() from useModal: spreads onto a React element */
export interface UseModalContainerProps extends Omit<ContainerProps, 'onClick'> {
  onClick: (event: ModalMouseEvent) => void
}
/** getContentProps() from useModal: spreads onto a React element */
export interface UseModalContentProps extends Omit<ContentProps, 'onKeyDown'> {
  onKeyDown: (event: ModalKeyboardEvent) => void
}
/** getCloseButtonProps() from useModal: spreads onto a React element */
export interface UseModalCloseButtonProps extends Omit<CloseButtonProps, 'onClick'> {
  onClick: (event: ModalMouseEvent) => void
}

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

  // Props getters (handlers accept React events and DOM events)
  getTriggerProps: () => UseModalTriggerProps
  getOverlayProps: () => UseModalOverlayProps
  getContainerProps: () => UseModalContainerProps
  getContentProps: () => UseModalContentProps
  getTitleProps: (id?: string) => TitleProps
  getDescriptionProps: (id?: string) => DescriptionProps
  getCloseButtonProps: () => UseModalCloseButtonProps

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

  // Props getters: the core handlers receive the DOM event behind a React event
  const getTriggerProps = useCallback((): UseModalTriggerProps => {
    const props = modalRef.current!.getTriggerProps()
    return { ...props, onClick: (e) => callWithNativeEvent(props.onClick, e) }
  }, [])
  const getOverlayProps = useCallback((): UseModalOverlayProps => {
    const props = modalRef.current!.getOverlayProps()
    return { ...props, onClick: (e) => callWithNativeEvent(props.onClick, e) }
  }, [])
  const getContainerProps = useCallback((): UseModalContainerProps => {
    const props = modalRef.current!.getContainerProps()
    return { ...props, onClick: (e) => callWithNativeEvent(props.onClick, e) }
  }, [])
  const getContentProps = useCallback((): UseModalContentProps => {
    const props = modalRef.current!.getContentProps()
    return { ...props, onKeyDown: (e) => callWithNativeEvent(props.onKeyDown, e) }
  }, [])
  const getTitleProps = useCallback(
    (id?: string) => modalRef.current!.getTitleProps(id),
    []
  )
  const getDescriptionProps = useCallback(
    (id?: string) => modalRef.current!.getDescriptionProps(id),
    []
  )
  const getCloseButtonProps = useCallback((): UseModalCloseButtonProps => {
    const props = modalRef.current!.getCloseButtonProps()
    return { ...props, onClick: (e) => callWithNativeEvent(props.onClick, e) }
  }, [])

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
