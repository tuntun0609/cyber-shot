import { Link } from '@tanstack/react-router'
import {
  ArrowUpRightIcon,
  MousePointer2Icon,
  ScissorsIcon,
  SunIcon,
} from 'lucide-react'
import { ItemImage } from '@/components/catalog/item-image'
import { Badge } from '@/components/ui/badge'
import { gallery, libraries } from '@/lib/catalog/home-data'
import * as m from '@/paraglide/messages'
import { galleryImageSizes, libraryImageSizes } from './home-image-sizes'
import './home-benefits.css'

function PhotoFolder() {
  return (
    <div className='relative h-26 w-32'>
      <div className='bg-foreground/15 absolute inset-x-1 bottom-0 h-17 rounded-lg' />
      <div className='absolute inset-x-0 top-1 flex justify-center -space-x-4'>
        {gallery.slice(4, 7).map(({ imageSrc }) => (
          <span
            className='folder-print relative h-17 w-13 overflow-hidden rounded-md border-2 border-white bg-white shadow-xs first:translate-y-2 first:-rotate-12 last:translate-y-2 last:rotate-12 nth-2:z-10'
            key={imageSrc}
          >
            <ItemImage
              {...galleryImageSizes}
              alt=''
              aspectRatio={3 / 4}
              className='object-[50%_18%]'
              src={imageSrc}
            />
          </span>
        ))}
      </div>
      <div className='folder-cover absolute inset-x-0 bottom-0 z-10 origin-bottom'>
        <svg
          aria-hidden
          className='fill-background stroke-foreground/15 w-full'
          viewBox='0 0 128 58'
        >
          <path d='M1 9Q1 1 9 1H43Q48 1 52 5L56 9Q59 12 64 12H119Q127 12 127 20L124 48Q123 57 114 57H14Q5 57 4 48Z' />
        </svg>
        <img
          alt=''
          className='absolute bottom-3 left-1/2 size-6 -translate-x-1/2 -rotate-6'
          height={24}
          src='/logo.svg'
          width={24}
        />
      </div>
    </div>
  )
}

function PoseFilm() {
  return (
    <div className='relative w-44 -rotate-6 overflow-hidden rounded-sm bg-black px-1 py-3 dark:ring-1 dark:ring-white/20'>
      <svg
        aria-hidden
        className='absolute inset-1 w-42 text-white'
        viewBox='0 0 168 80'
      >
        <path
          d='M0 2H168M0 78H168'
          stroke='currentColor'
          strokeDasharray='4 5'
          strokeWidth='4'
        />
      </svg>
      <div className='overflow-hidden'>
        <div className='pose-frames flex gap-1.5'>
          {libraries.pose.items.map(({ id, thumbSrc }) => (
            <span
              className='relative h-16 w-13 shrink-0 overflow-hidden rounded-xs bg-white'
              key={id}
            >
              <ItemImage
                {...libraryImageSizes}
                alt=''
                aspectRatio={3 / 4}
                className='brightness-[0.625] contrast-[4]'
                fit='contain'
                src={thumbSrc}
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function PromptCollage() {
  return (
    <div className='relative h-26 w-44'>
      <div className='prompt-print absolute top-0 right-2 h-26 w-20 rotate-8 overflow-hidden rounded-lg border-3 border-white bg-white shadow-xs'>
        <ItemImage
          {...galleryImageSizes}
          alt=''
          aspectRatio={3 / 4}
          src={gallery[0].imageSrc}
        />
      </div>
      <Badge className='prompt-hair bg-background text-foreground border-foreground/10 absolute top-3 right-18 h-7 -rotate-6 gap-1.5 px-3 shadow-xs'>
        <ScissorsIcon />
        {m.home_page_short()}
      </Badge>
      <Badge className='prompt-light absolute top-13 right-20 h-7 rotate-4 gap-1.5 px-2 text-[11px] shadow-xs'>
        <SunIcon />
        {m.prompt_field_window_light()}
      </Badge>
      <MousePointer2Icon
        className='prompt-cursor fill-foreground stroke-background absolute top-17 right-18 size-7 -rotate-6'
        strokeWidth={1.5}
      />
    </div>
  )
}

export function HomeBenefits() {
  const benefits = [
    {
      art: PhotoFolder,
      title: m.home_free_title(),
      description: m.home_free_description(),
      destination: m.blog_tools_hair_library(),
      to: '/hair',
    },
    {
      art: PoseFilm,
      title: m.home_ai_title(),
      description: m.home_ai_description(),
      destination: m.blog_tools_pose_library(),
      to: '/pose',
    },
    {
      art: PromptCollage,
      title: m.home_mix_title(),
      description: m.home_mix_description(),
      destination: m.prompt_tool_prompt_builder(),
      to: '/tools/prompt',
    },
  ] as const

  return (
    <ul className='mx-auto mt-16 grid max-w-lg auto-rows-fr gap-5 md:mt-24 md:max-w-none md:grid-cols-3 md:gap-6 lg:mt-28 lg:gap-14'>
      {benefits.map(({ art: Art, title, description, destination, to }) => (
        <li className='min-w-0' key={to}>
          <Link
            className='home-benefit can-hover:hover:bg-card focus-visible:bg-card flex h-full items-center gap-3 overflow-hidden rounded-3xl p-4 min-[375px]:px-5 md:flex-col md:gap-5 md:pt-5 md:pb-6 md:text-center'
            title={destination}
            to={to}
          >
            <div
              aria-hidden
              className='pointer-events-none order-last grid h-22 w-[38%] shrink-0 place-content-center select-none md:order-first md:h-30 md:w-full'
            >
              <div className='scale-55 min-[375px]:scale-65 min-[480px]:scale-85 md:scale-90 lg:scale-100'>
                <Art />
              </div>
            </div>
            <div className='flex-1 md:max-w-68 md:flex-none'>
              <h2 className='flex items-center gap-1.5 font-semibold md:justify-center md:text-lg'>
                {title}
                <ArrowUpRightIcon
                  aria-hidden
                  className='benefit-arrow text-muted-foreground size-4 shrink-0'
                />
                <span className='sr-only'>{destination}</span>
              </h2>
              <p className='text-muted-foreground mt-2 text-sm leading-relaxed text-balance md:mt-2.5'>
                {description}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
