import type { ReactNode } from 'react'
import { BlogImage } from '@/components/blog/blog-image'
import * as m from '@/paraglide/messages'

interface HairstyleCardProps {
  alt: string
  children: ReactNode
  image: string
  landscape?: boolean
}

export function HairstyleCard({
  alt,
  children,
  image,
  landscape = false,
}: HairstyleCardProps) {
  return (
    <div className='not-prose grid gap-4 sm:grid-cols-[2fr_3fr]'>
      <BlogImage
        alt={alt}
        card={landscape ? 'landscape' : 'portrait'}
        src={image}
      />
      <div className='bg-muted/50 space-y-3 rounded-xl p-5'>
        <p className='text-sm font-medium'>{m.blog_hairstyle_prompt()}</p>
        <div className='text-muted-foreground text-sm leading-relaxed'>
          {children}
        </div>
      </div>
    </div>
  )
}
