import {
  chroma,
  clamp,
  hue,
  labDistanceSquared,
  rgbToHex,
  rgbToLab,
} from "./color-space";
import type {
  AnalysisSettings,
  ColorAnalysis,
  Lab,
  PaletteColor,
  Pixels,
  Region,
  RGB,
} from "./types";

interface ColorBin {
  b: number;
  g: number;
  r: number;
  weight: number;
}

interface ColorPoint {
  lab: Lab;
  rgb: RGB;
  weight: number;
}

export function regionBounds(pixels: Pixels, region: Region | null) {
  const x = Math.floor(clamp(region?.x ?? 0) * pixels.width);
  const y = Math.floor(clamp(region?.y ?? 0) * pixels.height);
  return {
    x,
    y,
    right: Math.ceil(
      clamp((region?.x ?? 0) + (region?.width ?? 1)) * pixels.width
    ),
    bottom: Math.ceil(
      clamp((region?.y ?? 0) + (region?.height ?? 1)) * pixels.height
    ),
  };
}

function addColor(bins: Map<number, ColorBin>, rgb: RGB, weight: number): void {
  // 5-bit bins bound clustering cost. Means retain the original RGB values.
  const key =
    Math.floor(rgb[0] / 8) * 1024 +
    Math.floor(rgb[1] / 8) * 32 +
    Math.floor(rgb[2] / 8);
  const bin = bins.get(key) ?? { r: 0, g: 0, b: 0, weight: 0 };
  bin.r += rgb[0] * weight;
  bin.g += rgb[1] * weight;
  bin.b += rgb[2] * weight;
  bin.weight += weight;
  bins.set(key, bin);
}

function nearestCenter(lab: Lab, centers: Lab[]): number {
  let index = 0;
  let distance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < centers.length; i += 1) {
    const nextDistance = labDistanceSquared(lab, centers[i]);
    if (nextDistance < distance) {
      distance = nextDistance;
      index = i;
    }
  }
  return index;
}

function initialCenters(points: ColorPoint[], count: number): Lab[] {
  const centers = [points[0].lab];
  const distances = new Float64Array(points.length).fill(
    Number.POSITIVE_INFINITY
  );
  while (centers.length < count) {
    let bestIndex = -1;
    let bestScore = 0;
    for (let i = 0; i < points.length; i += 1) {
      distances[i] = Math.min(
        distances[i],
        labDistanceSquared(points[i].lab, centers.at(-1) ?? points[0].lab)
      );
      const score = distances[i] * Math.sqrt(points[i].weight);
      if (distances[i] >= 16 && score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    if (bestIndex < 0) {
      break;
    }
    centers.push(points[bestIndex].lab);
  }
  return centers;
}

function updateCenters(points: ColorPoint[], centers: Lab[]) {
  const sums = centers.map<Lab & { weight: number }>(() => ({
    l: 0,
    a: 0,
    b: 0,
    weight: 0,
  }));
  for (const point of points) {
    const sum = sums[nearestCenter(point.lab, centers)];
    sum.l += point.lab.l * point.weight;
    sum.a += point.lab.a * point.weight;
    sum.b += point.lab.b * point.weight;
    sum.weight += point.weight;
  }
  const next = sums.map((sum, i) =>
    sum.weight
      ? { l: sum.l / sum.weight, a: sum.a / sum.weight, b: sum.b / sum.weight }
      : centers[i]
  );
  return {
    next,
    converged: next.every(
      (center, i) => labDistanceSquared(center, centers[i]) < 0.01
    ),
  };
}

function refineCenters(points: ColorPoint[], initial: Lab[]): Lab[] {
  let centers = initial;
  for (let iteration = 0; iteration < 16; iteration += 1) {
    const { next, converged } = updateCenters(points, centers);
    centers = next;
    if (converged) {
      break;
    }
  }
  return centers;
}

function palette(
  bins: Map<number, ColorBin>,
  count: number,
  totalWeight: number
): PaletteColor[] {
  if (!(bins.size && totalWeight)) {
    return [];
  }
  const points: ColorPoint[] = Array.from(bins.values(), (bin) => {
    const rgb: RGB = [
      bin.r / bin.weight,
      bin.g / bin.weight,
      bin.b / bin.weight,
    ];
    return { rgb, lab: rgbToLab(...rgb), weight: bin.weight };
  }).sort(
    (a, b) =>
      b.weight - a.weight ||
      a.rgb[0] - b.rgb[0] ||
      a.rgb[1] - b.rgb[1] ||
      a.rgb[2] - b.rgb[2]
  );
  const centers = refineCenters(points, initialCenters(points, count));
  const groups = centers.map(() => ({ r: 0, g: 0, b: 0, weight: 0 }));
  for (const point of points) {
    const group = groups[nearestCenter(point.lab, centers)];
    group.r += point.rgb[0] * point.weight;
    group.g += point.rgb[1] * point.weight;
    group.b += point.rgb[2] * point.weight;
    group.weight += point.weight;
  }
  return groups
    .filter((group) => group.weight > 0)
    .map((group) => {
      const rgb: RGB = [
        Math.round(group.r / group.weight),
        Math.round(group.g / group.weight),
        Math.round(group.b / group.weight),
      ];
      const lab = rgbToLab(...rgb);
      return {
        rgb,
        hex: rgbToHex(rgb),
        lab,
        chroma: chroma(lab),
        hue: hue(lab),
        percentage: (group.weight / totalWeight) * 100,
      };
    })
    .sort((a, b) => b.percentage - a.percentage || a.hex.localeCompare(b.hex));
}

function percentile(histogram: number[], total: number, fraction: number) {
  if (!total) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < histogram.length; i += 1) {
    sum += histogram[i];
    if (sum >= total * fraction) {
      return i;
    }
  }
  return 100;
}

interface Histogram {
  bins: Map<number, ColorBin>;
  chromaSum: number;
  chromatic: number;
  chromaticBins: Map<number, ColorBin>;
  dark: number;
  highChroma: number;
  hueBins: number[];
  light: number;
  lightnessBins: number[];
  lightnessSum: number;
  weight: number;
}

function createHistogram(): Histogram {
  return {
    bins: new Map<number, ColorBin>(),
    chromaticBins: new Map<number, ColorBin>(),
    lightnessBins: new Array<number>(101).fill(0),
    hueBins: new Array<number>(12).fill(0),
    weight: 0,
    chromatic: 0,
    highChroma: 0,
    lightnessSum: 0,
    chromaSum: 0,
    dark: 0,
    light: 0,
  };
}

function accumulatePixel(
  stats: Histogram,
  data: Uint8ClampedArray,
  index: number,
  settings: AnalysisSettings
) {
  const alpha = data[index + 3] / 255;
  if (!alpha) {
    return;
  }
  const rgb: RGB = [data[index], data[index + 1], data[index + 2]];
  const lab = rgbToLab(...rgb);
  const c = chroma(lab);
  stats.weight += alpha;
  stats.lightnessSum += lab.l * alpha;
  stats.chromaSum += c * alpha;
  stats.lightnessBins[Math.floor(clamp(lab.l, 0, 100))] += alpha;
  if (lab.l < 100 / 3) {
    stats.dark += alpha;
  } else if (lab.l >= 200 / 3) {
    stats.light += alpha;
  }
  if (c > settings.highChroma) {
    stats.highChroma += alpha;
  }
  addColor(stats.bins, rgb, alpha);
  if (c >= settings.neutralChroma) {
    stats.chromatic += alpha;
    stats.hueBins[Math.min(11, Math.floor(hue(lab) / 30))] += alpha;
    addColor(stats.chromaticBins, rgb, alpha);
  }
}

export function analyzePixels(
  pixels: Pixels,
  settings: AnalysisSettings,
  region: Region | null = null
): ColorAnalysis {
  if (
    pixels.width <= 0 ||
    pixels.height <= 0 ||
    pixels.data.length !== pixels.width * pixels.height * 4
  ) {
    throw new Error("图片像素数据不完整，请重新选择图片。");
  }
  const bounds = regionBounds(pixels, region);
  const stats = createHistogram();
  for (let { y } = bounds; y < bounds.bottom; y += 1) {
    for (let { x } = bounds; x < bounds.right; x += 1) {
      accumulatePixel(stats, pixels.data, (y * pixels.width + x) * 4, settings);
    }
  }
  const {
    bins,
    chromaticBins,
    lightnessBins,
    hueBins,
    weight,
    chromatic,
    highChroma,
    lightnessSum,
    chromaSum,
    dark,
    light,
  } = stats;
  const percent = (value: number) => (weight ? (value / weight) * 100 : 0);
  const histogram = new Array<number>(10).fill(0);
  for (let i = 0; i < lightnessBins.length; i += 1) {
    histogram[Math.min(9, Math.floor(i / 10))] += percent(lightnessBins[i]);
  }
  return {
    palette: palette(bins, settings.colors, weight),
    chromaticPalette: palette(chromaticBins, settings.colors, weight),
    sampledPixels:
      Math.max(0, bounds.right - bounds.x) *
      Math.max(0, bounds.bottom - bounds.y),
    effectivePixels: weight,
    chromaticPercentage: percent(chromatic),
    highChromaPercentage: percent(highChroma),
    meanChroma: weight ? chromaSum / weight : 0,
    hueHistogram: hueBins.map((value) =>
      chromatic ? (value / chromatic) * 100 : 0
    ),
    lightness: {
      mean: weight ? lightnessSum / weight : 0,
      p05: percentile(lightnessBins, weight, 0.05),
      p95: percentile(lightnessBins, weight, 0.95),
      darkPercentage: percent(dark),
      midPercentage: percent(Math.max(0, weight - dark - light)),
      lightPercentage: percent(light),
      histogram,
    },
  };
}
