import { createFileRoute } from '@tanstack/react-router'
import { canonicalLinks } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

export const Route = createFileRoute('/_catalog/pose')({
  head: () => ({
    links: canonicalLinks('pose'),
    meta: pageMeta(
      m.blog_tools_pose_library(),
      m.pose_seated_standing_and_close_up_poses_with_ma()
    ),
  }),
})
