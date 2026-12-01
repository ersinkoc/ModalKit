/**
 * ModalClose component
 */

import type React from 'react'
import {
  type ReactElement,
  type ReactNode,
  type CSSProperties,
  Children,
  cloneElement,
  isValidElement,
} from 'react'
import { useModalComponentContext } from './Modal'
import { callWithNativeEvent } from '../events'
import { mergeAsChildProps } from '../slot'

/**
 * ModalClose props
 */
export interface ModalCloseProps {
  /** Render as child element instead of button */
  asChild?: boolean
  /** Custom aria-label */
  'aria-label'?: string
  /** Children */
  children?: React.ReactNode
  /** Additional class name */
  className?: string
  /** Additional styles */
  style?: CSSProperties
}

/**
 * Whether a React node renders text of its own (looks into elements' children,
 * not into what components render)
 */
function hasText(node: ReactNode): boolean {
  return Children.toArray(node).some((child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return String(child).trim() !== ''
    }
    return isValidElement(child) && hasText((child.props as { children?: ReactNode }).children)
  })
}

/**
 * Modal close button component.
 *
 * aria-label="Close" is only added when the button has no text of its own
 * (an icon button); a visible label such as "Cancel" stays the accessible name.
 */
export function ModalClose({
  asChild = false,
  'aria-label': ariaLabel,
  children,
  className,
  style,
}: ModalCloseProps): ReactElement {
  const { modal } = useModalComponentContext()
  const closeProps = modal.getCloseButtonProps()

  const handleClick = (e: React.MouseEvent) => {
    callWithNativeEvent(closeProps.onClick, e)
  }

  const { 'aria-label': defaultLabel, ...buttonProps } = closeProps

  if (asChild && isValidElement(children)) {
    const childProps = children.props as Record<string, unknown>
    // The child's own onClick runs first; preventDefault() skips ModalKit's
    return cloneElement(
      children as ReactElement<Record<string, unknown>>,
      mergeAsChildProps(childProps, {
        ...buttonProps,
        'aria-label':
          ariaLabel ??
          (childProps['aria-label'] as string | undefined) ??
          (hasText(childProps.children as ReactNode) ? undefined : defaultLabel),
        onClick: handleClick,
        className,
        style,
      })
    )
  }

  return (
    <button
      type={buttonProps.type}
      aria-label={ariaLabel ?? (hasText(children) ? undefined : defaultLabel)}
      data-modalkit-close=""
      onClick={handleClick}
      className={className}
      style={{
        background: 'none',
        border: 'none',
        padding: '4px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b7280',
        borderRadius: '4px',
        ...style,
      }}
    >
      {children ?? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M15 5L5 15M5 5L15 15"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  )
}
