import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { AnalysisResults } from '@/components/color/analysis-results'
import { analyzePixels } from '@/lib/color/analysis'
import { DEFAULT_SETTINGS } from '@/lib/color/types'
import * as m from '@/paraglide/messages'

const source = {
  data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]),
  id: 'sample',
  name: 'sample.png',
  width: 2,
  height: 1,
  originalWidth: 2,
  originalHeight: 1,
  url: '/sample.png',
}
const region = { x: 0.5, y: 0, width: 0.5, height: 1 }
const image = {
  source,
  region,
  busy: false,
  result: {
    full: analyzePixels(source, DEFAULT_SETTINGS),
    region: analyzePixels(source, DEFAULT_SETTINGS, region),
  },
}

test('单图框选透明区域时只显示一次提示，取消框选后回到全图', () => {
  const render = (selection: typeof region | null) =>
    renderToStaticMarkup(
      <AnalysisResults
        first={{ image: { ...image, region: selection }, scope: 'region' }}
        portrait={false}
        settings={DEFAULT_SETTINGS}
      />
    )
  const transparent = render(region)
  expect(
    transparent.split(
      m.analysis_view_this_area_is_transparent_select_another_im()
    )
  ).toHaveLength(2)
  expect(transparent).not.toContain('<canvas')
  expect(render(null)).toContain('#FF0000')
})

test('对比时左右两张图独立显示结果、加载状态和空位', () => {
  const render = (second: typeof source | null) =>
    renderToStaticMarkup(
      <AnalysisResults
        first={{ image, scope: 'full' }}
        portrait
        second={{
          image: { ...image, source: second, busy: true },
          scope: 'region',
        }}
        settings={DEFAULT_SETTINGS}
      />
    )
  const loading = render(source)
  expect(loading).toContain('#FF0000')
  expect(loading).toContain(m.analysis_view_portrait_view())
  expect(loading.match(/role="status"/gu)).toHaveLength(4)
  const empty = render(null)
  expect(empty).toContain(m.color_tool_import_an_image_to_see_its_analysis())
  expect(empty).not.toContain('role="status"')
})
