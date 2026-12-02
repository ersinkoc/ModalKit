import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { scrollLock, resetScrollLock } from '../../../src/features/scroll-lock'

describe('scroll-lock', () => {
  beforeEach(() => {
    resetScrollLock()
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
  })

  afterEach(() => {
    resetScrollLock()
  })

  describe('lock', () => {
    it('should lock body scroll', () => {
      scrollLock.lock()
      expect(document.body.style.overflow).toBe('hidden')
      scrollLock.unlock()
    })

    it('should mark as locked', () => {
      scrollLock.lock()
      expect(scrollLock.isLocked()).toBe(true)
      scrollLock.unlock()
    })

    it('should handle multiple lock calls', () => {
      scrollLock.lock()
      scrollLock.lock()
      expect(scrollLock.isLocked()).toBe(true)

      scrollLock.unlock()
      expect(scrollLock.isLocked()).toBe(true) // Still locked

      scrollLock.unlock()
      expect(scrollLock.isLocked()).toBe(false)
    })
  })

  describe('unlock', () => {
    it('should unlock body scroll', () => {
      scrollLock.lock()
      scrollLock.unlock()
      expect(document.body.style.overflow).not.toBe('hidden')
    })

    it('should mark as unlocked', () => {
      scrollLock.lock()
      scrollLock.unlock()
      expect(scrollLock.isLocked()).toBe(false)
    })

    it('should not fail if not locked', () => {
      expect(() => scrollLock.unlock()).not.toThrow()
    })

    it('should restore original styles', () => {
      document.body.style.overflow = 'auto'
      scrollLock.lock()
      scrollLock.unlock()
      expect(document.body.style.overflow).toBe('auto')
    })
  })

  describe('isLocked', () => {
    it('should return false when not locked', () => {
      expect(scrollLock.isLocked()).toBe(false)
    })

    it('should return true when locked', () => {
      scrollLock.lock()
      expect(scrollLock.isLocked()).toBe(true)
      scrollLock.unlock()
    })
  })

  describe('reference counting', () => {
    it('should only unlock on last unlock call', () => {
      scrollLock.lock()
      scrollLock.lock()
      scrollLock.lock()

      scrollLock.unlock()
      expect(scrollLock.isLocked()).toBe(true)

      scrollLock.unlock()
      expect(scrollLock.isLocked()).toBe(true)

      scrollLock.unlock()
      expect(scrollLock.isLocked()).toBe(false)
    })
  })

  describe('resetScrollLock', () => {
    it('should restore original styles when locked', () => {
      document.body.style.overflow = 'auto'
      scrollLock.lock()

      // Reset should restore styles
      resetScrollLock()

      expect(scrollLock.isLocked()).toBe(false)
      expect(document.body.style.overflow).toBe('auto')
    })

    it('should work even when not locked', () => {
      expect(() => resetScrollLock()).not.toThrow()
      expect(scrollLock.isLocked()).toBe(false)
    })
  })

  describe('scrollbar compensation', () => {
    function setClientWidth(width: number): void {
      Object.defineProperty(document.documentElement, 'clientWidth', {
        configurable: true,
        get: () => width,
      })
    }

    afterEach(() => {
      vi.restoreAllMocks()
      delete (document.documentElement as unknown as Record<string, unknown>).clientWidth
    })

    it('adds the scrollbar width to the body padding and restores it', () => {
      setClientWidth(window.innerWidth - 15)
      const createElement = document.createElement.bind(document)
      vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
        const el = createElement(tag)
        Object.defineProperty(el, 'offsetWidth', {
          get: () => (el.style.overflow === 'scroll' ? 100 : 85),
        })
        return el
      })
      document.body.style.paddingRight = '4px'

      scrollLock.lock()
      // computed padding is mocked to 0px in tests/setup.ts
      expect(document.body.style.paddingRight).toBe('15px')
      scrollLock.unlock()
      expect(document.body.style.paddingRight).toBe('4px')
    })

    it('does not add padding when the root keeps a stable scrollbar gutter', () => {
      setClientWidth(window.innerWidth - 15)
      const createElement = document.createElement.bind(document)
      vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
        const el = createElement(tag)
        Object.defineProperty(el, 'offsetWidth', {
          get: () => (el.style.overflow === 'scroll' ? 100 : 85),
        })
        return el
      })
      const computed = window.getComputedStyle
      vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) =>
        element === document.documentElement
          ? ({ scrollbarGutter: 'stable' } as CSSStyleDeclaration)
          : computed(element, pseudo)
      )
      scrollLock.lock()
      // The gutter stays when the scrollbar goes: padding would shift the content
      expect(document.body.style.paddingRight).toBe('')
      expect(document.body.style.overflow).toBe('hidden')
      scrollLock.unlock()
    })

    it('does not add padding when there is no scrollbar', () => {
      setClientWidth(window.innerWidth)
      scrollLock.lock()
      expect(document.body.style.paddingRight).toBe('')
      scrollLock.unlock()
    })
  })

  describe('iOS', () => {
    beforeEach(() => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'
      )
    })

    afterEach(() => {
      resetScrollLock()
      document.body.removeAttribute('style')
      vi.restoreAllMocks()
    })

    it('pins the body and restores the original inline styles and scroll position', () => {
      document.body.style.position = 'relative'
      document.body.style.top = '10px'
      document.body.style.width = '50%'
      vi.spyOn(window, 'scrollY', 'get').mockReturnValue(120)
      const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

      scrollLock.lock()
      expect(document.body.style.position).toBe('fixed')
      expect(document.body.style.top).toBe('-120px')
      expect(document.body.style.width).toBe('100%')

      scrollLock.unlock()
      expect(document.body.style.position).toBe('relative')
      expect(document.body.style.top).toBe('10px')
      expect(document.body.style.left).toBe('')
      expect(document.body.style.width).toBe('50%')
      expect(scrollTo).toHaveBeenCalledWith(0, 120)
    })

    it('resetScrollLock restores the pinned body', () => {
      vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
      scrollLock.lock()
      resetScrollLock()
      expect(document.body.style.position).toBe('')
      expect(scrollLock.isLocked()).toBe(false)
    })
  })
})
