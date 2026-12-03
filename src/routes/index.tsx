import { SignOutButton } from '@clerk/tanstack-react-start'
import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/components/site/home-page'
import { Button } from '@/components/ui/button'
import { canonicalLink } from '@/lib/canonical'
import { loadHome } from '@/lib/catalog/home.functions'

const HOME_TITLE = 'Cyber Shot｜人物写真发型与姿势参考图 中英文提示词库'

export const Route = createFileRoute('/')({
  component: Home,
  head: () => ({
    links: [canonicalLink()],
    meta: [
      { title: HOME_TITLE },
      {
        content:
          'Cyber Shot, 人物写真, 发型参考图, 发型三视图, 姿势参考图, 中英文提示词库',
        name: 'keywords',
      },
      { content: 'Cyber Shot', property: 'og:site_name' },
      { content: HOME_TITLE, property: 'og:title' },
      {
        content:
          '找发型，看三视图；选姿势，看动作线稿。每款素材都附中英文提示词，可直接复制，参考原图也可下载。',
        property: 'og:description',
      },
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
