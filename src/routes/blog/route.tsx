import { createFileRoute, Outlet } from '@tanstack/react-router'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'

export const Route = createFileRoute('/blog')({
  component: BlogLayout,
})

function BlogLayout() {
  return (
    <div className='flex min-h-screen flex-col'>
      <SiteHeader />
      <main className='mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14'>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
