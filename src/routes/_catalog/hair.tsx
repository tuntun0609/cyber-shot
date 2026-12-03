import { createFileRoute } from '@tanstack/react-router'
import { canonicalLink } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'

export const Route = createFileRoute('/_catalog/hair')({
  head: () => ({
    links: [canonicalLink('hair')],
    meta: pageMeta(
      '发型库',
      '披发、短发、卷发等发型素材，附中英文提示词与三视图参考图。'
    ),
  }),
})
