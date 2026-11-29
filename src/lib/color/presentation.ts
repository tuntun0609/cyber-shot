import { labToRgb, rgbToHex } from "./color-space";
import type { AnalysisSettings, ColorAnalysis, PaletteColor } from "./types";

export function percent(value: number): string {
  if (value > 0 && value < 0.1) {
    return "<0.1%";
  }
  return `${value.toFixed(1)}%`;
}

export const WHEEL_CENTER = 160;
export const WHEEL_RADIUS = 126;
export const WHEEL_MAX_CHROMA = 140;
export const WHEEL_RINGS = [35, 70, 105, 140];
export const WHEEL_COLORS = Array.from({ length: 120 }, (_, i) => {
  const angle = (i * Math.PI) / 60;
  return rgbToHex(
    labToRgb({ l: 65, a: 45 * Math.cos(angle), b: 45 * Math.sin(angle) })
  );
});

export function wheelPoint(color: PaletteColor) {
  return {
    x: WHEEL_CENTER + (color.lab.a / WHEEL_MAX_CHROMA) * WHEEL_RADIUS,
    y: WHEEL_CENTER - (color.lab.b / WHEEL_MAX_CHROMA) * WHEEL_RADIUS,
    radius: 30 * Math.sqrt(color.percentage / 100),
  };
}

export function explanations(
  analysis: ColorAnalysis,
  settings: AnalysisSettings,
  portrait: boolean,
  selected: boolean
): { title: string; body: string }[] {
  if (!analysis.effectivePixels) {
    return [
      {
        title: "没有可分析的像素",
        body: "当前范围完全透明，请更换图片或框选区域。",
      },
    ];
  }
  const [dominant] = analysis.palette;
  const topHues = [...analysis.hueHistogram].sort((a, b) => b - a);
  const items = [
    {
      title: "颜色的面积关系",
      body: `面积最大的代表色为 ${dominant.hex}，约占 ${percent(dominant.percentage)}。有彩像素（C* ≥ ${settings.neutralChroma}）占 ${percent(analysis.chromaticPercentage)}，高彩度像素（C* > ${settings.highChroma}）占 ${percent(analysis.highChromaPercentage)}。色板是近似聚类，并非原图逐色计数。`,
    },
    {
      title: "色相的集中程度",
      body: analysis.chromaticPercentage
        ? `有彩像素中，最集中的两个 30° 色相区间覆盖 ${percent(topHues[0] + topHues[1])}。区间边界可能切分相近颜色，这个数值不等同于“色相家族数量”。`
        : "当前阈值下没有明显有彩像素。黑白灰仍参与面积主色与明暗统计。",
    },
    {
      title: "明暗的范围与组织",
      body: `L* 平均 ${analysis.lightness.mean.toFixed(1)}，中间 90% 像素约落在 ${analysis.lightness.p05}–${analysis.lightness.p95}。分布统计不包含空间位置；可切换到感知黑白视图观察明暗大块与主体分离。`,
    },
  ];
  if (portrait) {
    items.push({
      title: selected ? "人像观察 · 当前选区" : "人像观察 · 全图",
      body: selected
        ? `选区平均彩度 C* 为 ${analysis.meanChroma.toFixed(1)}。如果选的是皮肤，可分别框选受光面与暗部观察色相变化；光线和肤色差异都会影响结果，不能据此自动判定偏色。`
        : "可框选皮肤、衣服或背景单独测量。观察脸部暗区是否受环境色影响、最鲜艳的颜色是否抢走视线；这些是观察提示，不是美感评分。",
    });
  }
  return items;
}
