import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'
import type { LensSearch } from '@/components/lens/lens-tool'
import { LensTool } from '@/components/lens/lens-tool'
import { canonicalLink } from '@/lib/canonical'
import { loadLensImages } from '@/lib/lens/lens.functions'

const toParam = (value: unknown) =>
  typeof value === 'string' ? value : undefined

export const Route = createFileRoute('/tools/lens')({
  component: LensPage,
  head: () => ({
    links: [canonicalLink('tools', 'lens')],
    meta: [
      { title: '镜头参数对比 · cyber-shot' },
      {
        content:
          '并排对比焦段、光圈、对焦位置在人像中的画面差异，附参数表与中英文提示词。',
        name: 'description',
      },
    ],
  }),
  loader: () => loadLensImages(),
  staleTime: Number.POSITIVE_INFINITY,
  validateSearch: (search: Record<string, unknown>): LensSearch => ({
    a: toParam(search.a),
    b: toParam(search.b),
    d: toParam(search.d),
    m: search.m === 'compare' ? 'compare' : undefined,
  }),
})

function LensPage() {
  const navigate = Route.useNavigate()
  const handleChange = useCallback(
    (search: LensSearch) =>
      navigate({ replace: true, resetScroll: false, search }),
    [navigate]
  )
  return (
    <LensTool
      images={Route.useLoaderData()}
      onChange={handleChange}
      search={Route.useSearch()}
    />
  )
}
