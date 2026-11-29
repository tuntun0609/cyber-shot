import { createServerFn } from "@tanstack/react-start";
import { imageUrl } from "../catalog";
import type { LensOption } from "./dimensions";
import { imageKey, LENS_DIMENSIONS } from "./dimensions";

export type LensImages = Record<string, string>;

// 图片 key 需要服务端环境变量拼出完整地址，未配置图片的取值不会出现在结果里
export const loadLensImages = createServerFn().handler(() => {
  const images: LensImages = {};
  for (const dimension of LENS_DIMENSIONS) {
    const options: readonly LensOption[] = dimension.options;
    for (const option of options) {
      if (option.image) {
        images[imageKey(dimension.key, option.id)] = imageUrl(option.image);
      }
    }
  }
  return images;
});
