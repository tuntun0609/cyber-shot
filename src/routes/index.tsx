import { SignOutButton } from '@clerk/tanstack-react-start'
import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/components/site/home-page'
import { Button } from '@/components/ui/button'
import { canonicalLinks, canonicalUrl } from '@/lib/canonical'
import { loadHome } from '@/lib/catalog/home.functions'
import { SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'

const HOME_TITLE = () => m.index_({ v0: String(SITE_NAME) })
const SHARE_IMAGE = canonicalUrl('studio-notes.png')
const SHARE_IMAGE_ALT = () =>
  m.index_cyber_shot_three_views_of_a_side_parted_fl()

export const Route = createFileRoute('/')({
  component: Home,
  head: () => ({
    links: canonicalLinks(),
    meta: [
      { title: HOME_TITLE() },
      {
        content: m.index_portraits_hairstyle_references_three_view_({
          v0: String(SITE_NAME),
        }),
        name: 'keywords',
      },
      { content: HOME_TITLE(), property: 'og:title' },
      {
        content: m.index_explore_hair_from_three_angles_and_poses_i(),
        property: 'og:description',
      },
      { content: SHARE_IMAGE, property: 'og:image' },
      { content: 'image/png', property: 'og:image:type' },
      { content: '1200', property: 'og:image:width' },
      { content: '630', property: 'og:image:height' },
      { content: SHARE_IMAGE_ALT(), property: 'og:image:alt' },
      { content: 'summary_large_image', name: 'twitter:card' },
      { content: SHARE_IMAGE, name: 'twitter:image' },
      { content: SHARE_IMAGE_ALT(), name: 'twitter:image:alt' },
    ],
  }),
  loader: () => loadHome(),
  staleTime: Number.POSITIVE_INFINITY,
  validateSearch: (
    search: Record<string, unknown>
  ): { notice?: 'admin-forbidden' } => ({
    notice: search.notice === 'admin-forbidden' ? 'admin-forbidden' : undefined,
  }),
})

function Home() {
  const { notice } = Route.useSearch()
  return (
    <>
      {notice === 'admin-forbidden' && (
        <div
          className='bg-muted flex flex-wrap items-center justify-center gap-3 px-4 py-3 text-sm'
          role='alert'
        >
          <p>{m.index_this_account_does_not_have_admin_access()}</p>
          <SignOutButton redirectUrl='/sign-in'>
            <Button size='sm' variant='outline'>
              {m.index_switch_account()}
            </Button>
          </SignOutButton>
        </div>
      )}
      <HomePage data={Route.useLoaderData()} />
    </>
  )
}
