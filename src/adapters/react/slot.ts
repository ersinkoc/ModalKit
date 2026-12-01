/**
 * Prop merging for `asChild` (ModalTrigger / ModalClose)
 * @internal
 */

import type React from 'react'

type ChildProps = Record<string, unknown>

/**
 * Props ModalKit puts on an `asChild` element. The element's own props are
 * merged in, Radix-style:
 * - `onClick`: the child's handler runs first; ModalKit's handler is skipped
 *   when the child called `event.preventDefault()`
 * - `className`: joined (child first)
 * - `style`: merged (the child's own style wins)
 * The child's `ref` is kept by `cloneElement`.
 */
export function mergeAsChildProps(
  childProps: ChildProps,
  slotProps: ChildProps & {
    onClick: (event: React.MouseEvent) => void
    className?: string
    style?: React.CSSProperties
  }
): ChildProps {
  const { onClick, className, style, ...rest } = slotProps
  const childOnClick = childProps.onClick as ((event: React.MouseEvent) => void) | undefined
  const childClassName = childProps.className as string | undefined
  const childStyle = childProps.style as React.CSSProperties | undefined

  return {
    ...rest,
    onClick: (event: React.MouseEvent) => {
      childOnClick?.(event)
      if (!event.defaultPrevented) onClick(event)
    },
    className: className ? `${childClassName || ''} ${className}`.trim() : childClassName,
    style: style ? { ...style, ...childStyle } : childStyle,
  }
}
