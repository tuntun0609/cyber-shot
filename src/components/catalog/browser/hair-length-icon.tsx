import { useId } from 'react'
import type { HairLengthPathTag } from './hair-length-paths'
import { HAIR_LENGTH_PATHS } from './hair-length-paths'

function mirrorX(x: number) {
  return 512 - x
}

function createTipClipPair(top: number, bottom: number) {
  const outerTop = 74
  const outerBottom = 76
  const innerTop = 204
  const innerBottom = 209
  const controlTopOuter = 110
  const controlTopInner = 158
  const controlBottomOuter = 165
  const controlBottomInner = 112

  return {
    left: `M${outerTop} ${top}C${controlTopOuter} ${top + 13} ${controlTopInner} ${top + 17} ${innerTop} ${top + 7}L${innerBottom} ${bottom}C${controlBottomOuter} ${bottom + 15} ${controlBottomInner} ${bottom + 10} ${outerBottom} ${bottom - 9}Z`,
    right: `M${mirrorX(outerTop)} ${top}C${mirrorX(controlTopOuter)} ${top + 13} ${mirrorX(controlTopInner)} ${top + 17} ${mirrorX(innerTop)} ${top + 7}L${mirrorX(innerBottom)} ${bottom}C${mirrorX(controlBottomOuter)} ${bottom + 15} ${mirrorX(controlBottomInner)} ${bottom + 10} ${mirrorX(outerBottom)} ${bottom - 9}Z`,
  }
}

const TIP_CLIPS = {
  短发: createTipClipPair(150, 320),
  中长发: createTipClipPair(215, 500),
  长发: createTipClipPair(220, 500),
} satisfies Record<HairLengthPathTag, ReturnType<typeof createTipClipPair>>

export function HairLengthIcon({ tag }: { tag: HairLengthPathTag }) {
  const id = useId().replaceAll(':', '')
  const shapeId = `${id}-shape`
  const baseClipId = `${id}-base-clip`
  const leftClipId = `${id}-left-clip`
  const rightClipId = `${id}-right-clip`
  const tipClip = TIP_CLIPS[tag]

  return (
    <svg
      aria-hidden='true'
      className='text-foreground/85 h-8 w-8'
      fill='none'
      viewBox='0 0 512 512'
    >
      <defs>
        <path
          d={HAIR_LENGTH_PATHS[tag]}
          id={shapeId}
          transform='translate(0 512) scale(0.1 -0.1)'
        />
        <clipPath id={baseClipId}>
          <path
            clipRule='evenodd'
            d={`M0 0H512V512H0Z ${tipClip.left} ${tipClip.right}`}
          />
        </clipPath>
        <clipPath id={leftClipId}>
          <path d={tipClip.left} />
        </clipPath>
        <clipPath id={rightClipId}>
          <path d={tipClip.right} />
        </clipPath>
      </defs>
      <use
        clipPath={`url(#${baseClipId})`}
        fill='currentColor'
        href={`#${shapeId}`}
        opacity='.82'
      />
      <g className='hair-length-sway-left'>
        <use
          clipPath={`url(#${leftClipId})`}
          fill='currentColor'
          href={`#${shapeId}`}
          opacity='.82'
        />
      </g>
      <g className='hair-length-sway-right'>
        <use
          clipPath={`url(#${rightClipId})`}
          fill='currentColor'
          href={`#${shapeId}`}
          opacity='.82'
        />
      </g>
    </svg>
  )
}
