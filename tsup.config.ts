import { defineConfig } from 'tsup'

// One build for both entry points with code splitting, so `@oxog/modalkit`
// and `@oxog/modalkit/react` share a single copy of the core (modal stack,
// scroll-lock counter and focus-trap stack are module-level singletons).
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'react/index': 'src/adapters/react/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  minify: true,
  treeshake: true,
  sourcemap: true,
  splitting: true,
  outDir: 'dist',
  external: ['react', 'react-dom'],
  esbuildOptions(options) {
    options.jsx = 'automatic'
  },
})
