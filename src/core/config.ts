/**
 * Default configuration and config utilities for ModalKit
 */

import type { ModalConfig } from '../types'

/**
 * Default modal configuration
 */
export const DEFAULT_CONFIG: Required<
  Omit<
    ModalConfig,
    | 'open'
    | 'initialFocusRef'
    | 'finalFocusRef'
    | 'portalTarget'
    | 'id'
    | 'ariaLabel'
    | 'ariaLabelledBy'
    | 'ariaDescribedBy'
    | 'onOpen'
    | 'onClose'
    | 'onOpenChange'
    | 'onAnimationStart'
    | 'onAnimationEnd'
    | 'onEscapeKeyDown'
    | 'onOverlayClick'
  >
> = {
  defaultOpen: false,
  closeOnOverlayClick: true,
  closeOnEscape: true,
  preventScroll: true,
  scrollBehavior: 'inside',
  trapFocus: true,
  autoFocus: true,
  restoreFocus: true,
  stackable: true,
  closeOnStackedOpen: false,
  animated: false,
  animationDuration: 200,
  disablePortal: false,
  role: 'dialog',
}

/**
 * Apply `changes` to `config`. An option that has a default and is given as
 * `undefined` gets its default back (as when it is left out), so a wrapper that
 * forwards its own optional props does not turn `true` defaults off.
 */
export function assignConfig(config: ModalConfig, changes: Partial<ModalConfig>): ModalConfig {
  const target = config as Record<string, unknown>
  const defaults = DEFAULT_CONFIG as Record<string, unknown>
  for (const [key, value] of Object.entries(changes)) {
    target[key] = value === undefined && key in defaults ? defaults[key] : value
  }
  return config
}

/**
 * Merge user config with defaults
 */
export function mergeConfig(config?: ModalConfig): ModalConfig {
  if (!config) return { ...DEFAULT_CONFIG }

  return assignConfig({ ...DEFAULT_CONFIG }, config)
}

/**
 * Get a resolved config value
 */
export function getConfigValue<K extends keyof ModalConfig>(
  config: ModalConfig,
  key: K,
  defaultValue: NonNullable<ModalConfig[K]>
): NonNullable<ModalConfig[K]> {
  const value = config[key]
  return value !== undefined ? value : defaultValue
}
