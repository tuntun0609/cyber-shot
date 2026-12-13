import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { BlogImage } from '@/components/blog/blog-image'

const src = 'https://img.portraitbase.cc/portraitbase/example.png'

test('正文图片按栏宽加载转换图，保留替代文字和标题', () => {
  const html = renderToStaticMarkup(
    <BlogImage alt='发型总览' src={src} title='示例' />
  )
  expect(html).toContain('loading="lazy"')
  expect(html).toContain('alt="发型总览"')
  expect(html).toContain('title="示例"')
  expect(html).toContain('srcSet="https://img.portraitbase.cc/cdn-cgi/image/')
  expect(html).toContain(`${src} 800w`)
  expect(html).toContain('46rem')
  expect(html).not.toContain('sizes="auto')
  expect(html).not.toContain(`src="${src}"`)
})

test('发型卡片保留横竖构图，按较窄的图片列选择尺寸', () => {
  for (const card of ['portrait', 'landscape'] as const) {
    const html = renderToStaticMarkup(
      <BlogImage alt='发型' card={card} src={src} />
    )
    expect(html).toContain(card === 'portrait' ? 'aspect-4/5' : 'aspect-3/2')
    expect(html).toContain('18rem')
    expect(html).toContain(`${src} 320w`)
    expect(html).toContain('loading="lazy"')
  }
})
