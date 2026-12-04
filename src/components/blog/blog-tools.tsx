import { Link } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  PersonStandingIcon,
  ScissorsIcon,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { TOOL_LINKS } from '@/components/site/tool-links'
import type { BlogToolKey } from '@/lib/blog'
import * as m from '@/paraglide/messages'

interface BlogToolMeta {
  icon: ComponentType<{ className?: string }>
  summary: string
  title: string
  to: '/hair' | '/pose' | '/tools/color' | '/tools/lens' | '/tools/prompt'
}

const TOOL_BY_PATH = Object.fromEntries(
  TOOL_LINKS.map((item) => [item.to, item])
) as Record<(typeof TOOL_LINKS)[number]['to'], (typeof TOOL_LINKS)[number]>

const BLOG_TOOL_MAP: Record<BlogToolKey, BlogToolMeta> = {
  color: TOOL_BY_PATH['/tools/color'],
  hair: {
    icon: ScissorsIcon,
    get summary() {
      return m.blog_tools_explore_three_view_hairstyles_by_length_an()
    },
    get title() {
      return m.blog_tools_hair_library()
    },
    to: '/hair',
  },
  lens: TOOL_BY_PATH['/tools/lens'],
  pose: {
    icon: PersonStandingIcon,
    get summary() {
      return m.blog_tools_find_mannequin_references_for_seated_stand()
    },
    get title() {
      return m.blog_tools_pose_library()
    },
    to: '/pose',
  },
  prompt: TOOL_BY_PATH['/tools/prompt'],
}

function resolveTools(keys?: readonly BlogToolKey[]): BlogToolMeta[] {
  if (!keys?.length) {
    return []
  }
  return keys
    .map((key) => BLOG_TOOL_MAP[key])
    .filter((item): item is BlogToolMeta => Boolean(item))
}

export function BlogRelatedTools({
  tools,
}: {
  tools?: readonly BlogToolKey[]
}) {
  const items = resolveTools(tools)
  if (items.length === 0) {
    return null
  }

  return (
    <section
      aria-label={m.blog_tools_related_resources_and_tools()}
      className='mt-12 border-t pt-8'
    >
      <h2 className='text-muted-foreground mb-4 text-xs font-medium tracking-widest'>
        {m.blog_tools_related_resources_and_tools()}
      </h2>
      <div className='grid gap-4 sm:grid-cols-2'>
        {items.map(({ icon: Icon, summary, title, to }) => (
          <Link
            className='bg-card ring-foreground/8 can-hover:hover:ring-foreground/20 group flex items-center justify-between gap-4 rounded-3xl p-5 ring-1 transition-colors'
            key={to}
            to={to}
          >
            <div className='flex min-w-0 items-start gap-3'>
              <span className='bg-background ring-foreground/10 grid size-9 shrink-0 place-items-center rounded-xl ring-1'>
                <Icon aria-hidden className='size-4' />
              </span>
              <div className='min-w-0'>
                <p className='font-medium'>{title}</p>
                <p className='text-muted-foreground mt-0.5 text-xs leading-relaxed'>
                  {summary}
                </p>
              </div>
            </div>
            <ArrowRightIcon
              aria-hidden
              className='text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5'
            />
          </Link>
        ))}
      </div>
    </section>
  )
}

export function BlogSidebarTools({
  tools,
}: {
  tools?: readonly BlogToolKey[]
}) {
  const items = resolveTools(tools)
  if (items.length === 0) {
    return null
  }

  return (
    <div className='bg-card ring-foreground/8 rounded-2xl p-4 ring-1'>
      <p className='text-muted-foreground mb-2.5 text-xs font-medium'>
        {m.blog_tools_in_this_article()}
      </p>
      <ul className='grid gap-1.5'>
        {items.map(({ icon: Icon, title, to }) => (
          <li key={to}>
            <Link
              className='can-hover:hover:bg-background flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors'
              to={to}
            >
              <span className='flex items-center gap-2'>
                <Icon aria-hidden className='text-muted-foreground size-3.5' />
                <span>{title}</span>
              </span>
              <ArrowUpRightIcon
                aria-hidden
                className='text-muted-foreground size-3.5'
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
