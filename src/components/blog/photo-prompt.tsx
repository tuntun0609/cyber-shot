import { ChevronDownIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { BlogImage } from '@/components/blog/blog-image'
import { CopyButton } from '@/components/catalog/copy-button'
import * as m from '@/paraglide/messages'

type PhotoPromptProps = {
  base?: string
  prompt: string
} & (
  | { alt: string; caption: string; image: string }
  | { alt?: never; caption?: never; image?: never }
)

export function PhotoPair({ children }: { children: ReactNode }) {
  return (
    <div className='not-prose my-6 grid items-start gap-4 sm:grid-cols-2'>
      {children}
    </div>
  )
}

export function PhotoPrompt({
  alt,
  base,
  caption,
  image,
  prompt,
}: PhotoPromptProps) {
  const text = base ? `${base}\n${prompt}` : prompt
  const content = (
    <div className='bg-muted/50 space-y-4 rounded-xl p-5'>
      <p className='text-sm leading-7 whitespace-pre-line select-text'>
        {text}
      </p>
      <CopyButton
        label={
          base ? m.case_gallery_copy_full_prompt() : m.prompt_tool_copy_prompt()
        }
        promptSource='blog'
        text={text}
      />
    </div>
  )

  if (!image) {
    return <div className='not-prose my-5'>{content}</div>
  }

  return (
    <figure className='not-prose mx-auto w-full max-w-md'>
      <a
        className='block cursor-zoom-in'
        href={image}
        rel='noreferrer'
        target='_blank'
      >
        <BlogImage alt={alt} card='portrait' src={image} />
      </a>
      <figcaption>
        <details className='group'>
          <summary className='flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md py-2 text-sm [&::-webkit-details-marker]:hidden'>
            <span className='font-medium'>{caption}</span>
            <span className='text-muted-foreground inline-flex shrink-0 items-center gap-1 group-hover:underline'>
              {m.case_gallery_full_prompt()}
              <ChevronDownIcon
                aria-hidden
                className='size-4 group-open:rotate-180'
              />
            </span>
          </summary>
          {content}
        </details>
      </figcaption>
    </figure>
  )
}
