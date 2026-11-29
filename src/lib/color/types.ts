export type RGB = [number, number, number];

export interface Lab {
  a: number;
  b: number;
  l: number;
}

/** Coordinates relative to the oriented image, in [0, 1]. */
export interface Region {
  height: number;
  width: number;
  x: number;
  y: number;
}

export interface AnalysisSettings {
  colors: number;
  highChroma: number;
  neutralChroma: number;
}

export const DEFAULT_SETTINGS: AnalysisSettings = {
  colors: 6,
  neutralChroma: 12,
  highChroma: 60,
};

export interface Pixels {
  data: Uint8ClampedArray;
  height: number;
  width: number;
}

export interface SourceImage extends Pixels {
  id: string;
  name: string;
  originalHeight: number;
  originalWidth: number;
  url: string;
}

export interface PaletteColor {
  chroma: number;
  hex: string;
  hue: number;
  lab: Lab;
  /** Percentage of all alpha-weighted pixels in the analyzed scope. */
  percentage: number;
  rgb: RGB;
}

export interface ColorAnalysis {
  chromaticPalette: PaletteColor[];
  chromaticPercentage: number;
  effectivePixels: number;
  highChromaPercentage: number;
  /** Twelve 30° Lab hue bins; percentages of chromatic pixels only. */
  hueHistogram: number[];
  lightness: {
    mean: number;
    p05: number;
    p95: number;
    darkPercentage: number;
    midPercentage: number;
    lightPercentage: number;
    histogram: number[];
  };
  meanChroma: number;
  palette: PaletteColor[];
  sampledPixels: number;
}

export interface AnalysisResult {
  full: ColorAnalysis;
  region: ColorAnalysis | null;
}

export interface AnalysisRequest {
  pixels: Pixels;
  region: Region | null;
  settings: AnalysisSettings;
}

export type AnalysisResponse =
  | { success: true; result: AnalysisResult }
  | { success: false; error: string };
