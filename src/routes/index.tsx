import { SignOutButton } from '@clerk/tanstack-react-start'
import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/components/site/home-page'
import { Button } from '@/components/ui/button'
import { canonicalLink, canonicalUrl } from '@/lib/canonical'
import { loadHome } from '@/lib/catalog/home.functions'
import { SITE_NAME } from '@/lib/site'

const HOME_TITLE = `${SITE_NAME}｜人物写真发型与姿势参考图 中英文提示词库`
const SHARE_IMAGE = canonicalUrl('studio-notes.png')
const SHARE_IMAGE_ALT =
  'Cyber Shot「开拍之前」：偏分外翻短发三视图、侧倾双手比心站姿线稿，以及模特采用同款发型和姿势的黑白写真。'

export const Route = createFileRoute('/')({
  component: Home,
  head: () => ({
    links: [canonicalLink()],
    meta: [
      { title: HOME_TITLE },
      {
        content: `${SITE_NAME}, 人物写真, 发型参考图, 发型三视图, 姿势参考图, 中英文提示词库`,
        name: 'keywords',
      },
      { content: HOME_TITLE, property: 'og:title' },
      {
        content:
          '找发型，看三视图；选姿势，看动作线稿。每款素材都附中英文提示词，可直接复制，参考原图也可下载。',
        property: 'og:description',
      },
      { content: SHARE_IMAGE, property: 'og:image' },
      { content: 'image/png', property: 'og:image:type' },
      { content: '1200', property: 'og:image:width' },
      { content: '630', property: 'og:image:height' },
      { content: SHARE_IMAGE_ALT, property: 'og:image:alt' },
      { content: 'summary_large_image', name: 'twitter:card' },
      { content: SHARE_IMAGE, name: 'twitter:image' },
      { content: SHARE_IMAGE_ALT, name: 'twitter:image:alt' },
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
          <p>当前账号没有后台访问权限。</p>
          <SignOutButton redirectUrl='/sign-in'>
            <Button size='sm' variant='outline'>
              切换账号
            </Button>
          </SignOutButton>
        </div>
      )}
      <HomePage data={Route.useLoaderData()} />
    </>
  )
}
