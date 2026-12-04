import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'
import type { LensSearch } from '@/components/lens/lens-tool'
import { LensTool } from '@/components/lens/lens-tool'
import { canonicalLinks } from '@/lib/canonical'
import { loadLensImages } from '@/lib/lens/lens.functions'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

const toParam = (value: unknown) =>
  typeof value === 'string' ? value : undefined

export const Route = createFileRoute('/tools/lens')({
  component: LensPage,
  head: () => ({
    links: canonicalLinks('tools', 'lens'),
    meta: pageMeta(
      m.lens_tool_lens_comparison(),
      m.lens_compare_focal_length_aperture_and_focus_in()
    ),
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
