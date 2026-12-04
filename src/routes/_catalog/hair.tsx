import { createFileRoute } from '@tanstack/react-router'
import { canonicalLinks } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

export const Route = createFileRoute('/_catalog/hair')({
  head: () => ({
    links: canonicalLinks('hair'),
    meta: pageMeta(
      m.blog_tools_hair_library(),
      m.hair_long_short_and_curly_hairstyles_with_chine()
    ),
  }),
})
