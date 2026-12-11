import { SignOutButton } from '@clerk/tanstack-react-start'
import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/components/home/home-page'
import { Button } from '@/components/ui/button'
import { canonicalLinks, canonicalUrl } from '@/lib/canonical'
import { loadHome } from '@/lib/catalog/home.functions'
import { SITE_NAME, shareImageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

const HOME_TITLE = () => m.index_({ v0: String(SITE_NAME) })
const HOME_DESCRIPTION = () =>
  m.index_explore_hair_from_three_angles_and_poses_i()
const SHARE_IMAGE = canonicalUrl('studio-notes.png')
const SHARE_IMAGE_ALT = () =>
  m.index_cyber_shot_three_views_of_a_side_parted_fl()

export const Route = createFileRoute('/')({
  component: Home,
  head: () => {
    const title = HOME_TITLE()
    const description = HOME_DESCRIPTION()
    return {
      links: canonicalLinks(),
      meta: [
        { title },
        { content: description, name: 'description' },
        {
          content: m.index_portraits_hairstyle_references_three_view_({
            v0: String(SITE_NAME),
          }),
          name: 'keywords',
        },
        { content: title, property: 'og:title' },
        { content: description, property: 'og:description' },
        { content: title, name: 'twitter:title' },
        { content: description, name: 'twitter:description' },
        ...shareImageMeta({
          alt: SHARE_IMAGE_ALT(),
          height: 630,
          src: SHARE_IMAGE,
          type: 'image/png',
          width: 1200,
        }),
      ],
    }
  },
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
