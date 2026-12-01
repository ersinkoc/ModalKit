/**
 * Bridge between React synthetic events and the DOM-typed core handlers
 * @internal
 */

import type React from 'react'

type Synthetic<E extends Event> = React.SyntheticEvent<Element, E>

function isSyntheticEvent<E extends Event>(event: E | Synthetic<E>): event is Synthetic<E> {
  return (
    typeof (event as Synthetic<E>).isDefaultPrevented === 'function' &&
    typeof (event as Synthetic<E>).nativeEvent === 'object'
  )
}

/**
 * Call a core handler with the DOM event behind a React event (or with a DOM
 * event as-is). preventDefault()/stopPropagation() done by the core handler are
 * mirrored on the React event so React handlers see them too.
 */
export function callWithNativeEvent<E extends Event>(
  handler: (event: E) => void,
  event: E | Synthetic<E>
): void {
  if (!isSyntheticEvent(event)) {
    handler(event)
    return
  }
  const native = event.nativeEvent
  handler(native)
  if (native.defaultPrevented && !event.isDefaultPrevented()) event.preventDefault()
  if (native.cancelBubble && !event.isPropagationStopped()) event.stopPropagation()
}
