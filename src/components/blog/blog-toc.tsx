import type { TableOfContents } from 'fumadocs-core/toc'
import { TOCItem } from 'fumadocs-core/toc'
import { BlogSidebarTools } from '@/components/blog/blog-tools'
import type { BlogToolKey } from '@/lib/blog'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

export function BlogDesktopToc({
  items,
  tools,
}: {
  items: TableOfContents
  tools?: readonly BlogToolKey[]
}) {
  const hasToc = items.length > 0
  const hasTools = Boolean(tools?.length)

  if (!(hasToc || hasTools)) {
    return null
  }

  return (
    <aside
      aria-label={m.blog_toc_on_this_page()}
      className='sticky top-24 hidden space-y-6 lg:block'
    >
      {hasToc && (
        <nav aria-label={m.blog_toc_contents()}>
          <p className='text-muted-foreground mb-3 text-xs font-medium'>
            {m.blog_toc_contents()}
          </p>
          <ul className='border-border space-y-1 border-l'>
            {items.map((item) => (
              <li key={item.url}>
                <TOCItem
                  className={cn(
                    'text-muted-foreground can-hover:hover:text-foreground data-[active=true]:border-foreground data-[active=true]:text-foreground -ml-px block border-l-2 border-transparent py-1 text-sm leading-snug transition-colors data-[active=true]:font-medium',
                    item.depth <= 2 ? 'pl-3.5' : 'pl-6 text-xs'
                  )}
                  href={item.url}
                >
                  {item.title}
                </TOCItem>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <BlogSidebarTools tools={tools} />
    </aside>
  )
}
