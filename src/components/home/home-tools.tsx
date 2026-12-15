import { Link } from '@tanstack/react-router'
import { ArrowUpRightIcon, SparklesIcon } from 'lucide-react'
import { ItemImage } from '@/components/catalog/item-image'
import { TOOL_LINKS } from '@/components/site/tool-links'
import { colorSample, lensSamples, libraries } from '@/lib/catalog/home-data'
import * as m from '@/paraglide/messages'
import { galleryImageSizes, libraryImageSizes } from './home-image-sizes'

function PromptStudy() {
  return (
    <div className='relative h-36 w-52'>
      <div className='tool-left absolute top-1 left-4 h-25 w-19 -rotate-12 overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-xs'>
        <ItemImage
          {...libraryImageSizes}
          alt=''
          aspectRatio={3 / 4}
          className='object-top'
          src={libraries.hair.items[1].thumbSrc}
        />
      </div>
      <div className='tool-right absolute top-2 right-9 h-25 w-19 rotate-12 overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-xs ring-1 ring-black/5'>
        <ItemImage
          {...libraryImageSizes}
          alt=''
          aspectRatio={3 / 4}
          className='brightness-[0.625] contrast-[4]'
          fit='contain'
          src={libraries.pose.items[1].thumbSrc}
        />
      </div>
      <div className='tool-bar bg-background ring-foreground/10 absolute right-1 bottom-1 flex w-44 items-center gap-3 rounded-2xl p-3 shadow-sm ring-1'>
        <div className='flex-1 space-y-1.5'>
          <div className='bg-foreground/35 h-1 rounded-full' />
          <div className='bg-foreground/20 h-1 w-4/5 rounded-full' />
          <div className='bg-foreground/20 h-1 w-2/3 rounded-full' />
        </div>
        <span className='bg-primary text-primary-foreground grid size-8 place-items-center rounded-full'>
          <SparklesIcon className='size-4' />
        </span>
      </div>
    </div>
  )
}

function ColorStudy() {
  return (
    <div className='relative h-36 w-44'>
      <div className='tool-left absolute top-0 left-4 h-36 w-29 -rotate-6 overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-xs'>
        <ItemImage
          {...galleryImageSizes}
          alt=''
          aspectRatio={4 / 5}
          src={colorSample.imageSrc}
        />
      </div>
      <div className='tool-right absolute right-5 bottom-0 flex h-32 w-11 rotate-9 flex-col overflow-hidden rounded-lg border-[3px] border-white bg-white shadow-sm'>
        {colorSample.palette.map((color) => (
          <div
            className='flex-1'
            key={color}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  )
}

function LensStudy() {
  return (
    <div className='flex -space-x-3'>
      {lensSamples.map(({ src, label }) => (
        <div
          className='lens-photo relative h-32 w-24 overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-xs first:-translate-y-1 first:-rotate-8 last:translate-y-1 last:rotate-8'
          key={label}
        >
          <ItemImage
            alt=''
            aspectRatio={3 / 4}
            breakpoints={[120, 240, 360]}
            sizes='96px'
            src={src}
          />
          <span className='absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white'>
            {label}
          </span>
        </div>
      ))}
    </div>
  )
}

const [colorTool, promptTool, lensTool] = TOOL_LINKS
const studies = [
  { tool: promptTool, Illustration: PromptStudy },
  { tool: colorTool, Illustration: ColorStudy },
  { tool: lensTool, Illustration: LensStudy },
]

export function HomeTools() {
  return (
    <section className='mt-24 md:mt-28 lg:mt-36'>
      <h2 className='mb-7 text-2xl font-semibold tracking-tight lg:mb-10 lg:text-4xl'>
        {m.site_navigation_creative_tools()}
      </h2>
      <div className='grid grid-cols-1 gap-5 md:grid-cols-3'>
        {studies.map(({ tool, Illustration }) => (
          <Link
            className='home-study group flex items-center gap-4 rounded-2xl md:block'
            key={tool.to}
            to={tool.to}
          >
            <div
              aria-hidden
              className='bg-card grid h-28 w-[38%] shrink-0 place-content-center overflow-hidden rounded-2xl select-none sm:h-36 md:h-48 md:w-full md:rounded-3xl lg:h-56'
            >
              <div className='scale-45 min-[375px]:scale-55 min-[500px]:scale-70 md:scale-85 lg:scale-100'>
                <Illustration />
              </div>
            </div>
            <div className='min-w-0 md:mt-5 md:px-1'>
              <h3 className='flex items-center gap-2 text-base font-semibold lg:text-xl'>
                {tool.title}
                <ArrowUpRightIcon
                  aria-hidden
                  className='text-muted-foreground can-hover:motion-safe:group-hover:translate-x-0.5 can-hover:motion-safe:group-hover:-translate-y-0.5 size-4 shrink-0 motion-safe:transition-transform lg:size-5'
                />
              </h3>
              <p className='text-muted-foreground mt-1.5 text-sm leading-relaxed text-pretty'>
                {tool.summary}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
