import { createFileRoute } from '@tanstack/react-router'
import { canonicalLink } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'

export const Route = createFileRoute('/_catalog/pose')({
  head: () => ({
    links: [canonicalLink('pose')],
    meta: pageMeta(
      '姿势库',
      '坐姿、站姿、近景等动作素材，附中英文提示词与黑线白模参考图。'
    ),
  }),
})
