import { isBuiltin } from 'node:module'
import { paraglideRspackPlugin } from '@inlang/paraglide-js'
import { defineConfig } from '@rsbuild/core'
import { pluginMdx } from '@rsbuild/plugin-mdx'
import { pluginReact } from '@rsbuild/plugin-react'
import { tanstackStart } from '@tanstack/react-start/plugin/rsbuild'
import { rehypeToc } from 'fumadocs-core/mdx-plugins/rehype-toc'
import { remarkHeading } from 'fumadocs-core/mdx-plugins/remark-heading'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import remarkReadingTime from 'remark-reading-time'
import remarkMdxReadingTime from 'remark-reading-time/mdx.js'

export default defineConfig(({ command }) => ({
  environments:
    command === 'build'
      ? {
          ssr: {
            output: { module: true },
            tools: {
              rspack(config) {
                config.externalsPresets = {
                  ...config.externalsPresets,
                  node: false,
                }
                config.externals = [
                  ({ request }, callback) => {
                    if (request === 'cloudflare:workers') {
                      return callback(null, `module ${request}`)
                    }
                    if (!(request && isBuiltin(request))) {
                      return callback()
                    }
                    const specifier = request.startsWith('node:')
                      ? request
                      : `node:${request}`
                    return callback(null, `module ${specifier}`)
                  },
                ]
              },
            },
          },
        }
      : undefined,
  plugins: [
    pluginReact(),
    pluginMdx({
      extensions: ['.mdx'],
      mdxLoaderOptions: {
        remarkPlugins: [
          remarkFrontmatter,
          remarkMdxFrontmatter,
          remarkReadingTime,
          remarkMdxReadingTime,
          remarkHeading,
        ],
        rehypePlugins: [rehypeToc],
      },
    }),
    tanstackStart(),
  ],
  server: { port: 3000 },
  tools: {
    rspack: {
      plugins: [
        paraglideRspackPlugin({
          project: './project.inlang',
          emitTsDeclarations: true,
        }),
      ],
    },
  },
}))
