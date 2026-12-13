// 标题和下方画廊、素材库共用同一份响应式图片，切换快捷词时可直接复用缓存。
export const galleryImageSizes = {
  breakpoints: [240, 400, 640],
  sizes: '(max-width: 767px) 32vw, (max-width: 1023px) 18vw, 185px',
}

export const libraryImageSizes = {
  breakpoints: [180, 360, 540],
  sizes:
    '(max-width: 479px) 46vw, (max-width: 971px) 24vw, (max-width: 1200px) 16vw, 176px',
}
