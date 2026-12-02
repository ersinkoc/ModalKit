import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import type { BrowserCommandContext } from 'vitest/node'

// Real-browser tests (Chromium through Playwright): what happy-dom cannot show,
// such as trusted keyboard and mouse input, sequential focus navigation, real
// scrollbars and layout. Locally, `PW_CHANNEL=chrome npm run test:browser`
// uses the installed Chrome.
const channel = process.env.PW_CHANNEL

/** Convert test-frame client coordinates to page coordinates (the frame may be offset or scaled). */
async function toPage(context: BrowserCommandContext, x: number, y: number) {
  const frame = await context.frame()
  const element = await frame.frameElement()
  const box = await element.boundingBox()
  if (!box) throw new Error('The test frame has no box')
  const width = await frame.evaluate(() => window.innerWidth)
  const scale = box.width / width
  return { x: box.x + x * scale, y: box.y + y * scale }
}

export default defineConfig({
  test: {
    include: ['tests/browser/**/*.browser.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        // Headless Chromium hides scrollbars by default; the scroll lock tests need them.
        launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], ...(channel && { channel }) },
      }),
      viewport: { width: 800, height: 600 },
      screenshotFailures: false,
      commands: {
        /** Trusted mouse input at test-frame client coordinates. */
        async mouse(context, action: 'down' | 'move' | 'up', x: number, y: number, steps = 1) {
          const { page } = context
          const point = await toPage(context, x, y)
          await page.mouse.move(point.x, point.y, { steps })
          if (action === 'down') await page.mouse.down()
          if (action === 'up') await page.mouse.up()
        },
      },
      instances: [{ browser: 'chromium' }],
    },
  },
})
