import { defineConfig } from '@inlang/paraglide-js'

export default defineConfig({
  outdir: './src/paraglide',
  strategy: ['url', 'baseLocale'],
  outputStructure: 'locale-modules',
  urlPatterns: [
    {
      pattern: '/:path(.*)?',
      localized: [
        ['zh', '/zh/:path(.*)?'],
        ['ja', '/ja/:path(.*)?'],
        ['en', '/en/:path(.*)?'],
      ],
    },
  ],
})
