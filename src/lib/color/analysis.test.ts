import { describe, expect, test } from "bun:test";
import { analyzePixels } from "./analysis";
import { grayChannel, labToRgb, rgbToLab } from "./color-space";
import { createReportData } from "./report";
import type { Pixels, RGB } from "./types";
import { DEFAULT_SETTINGS } from "./types";

function pixels(colors: number[][], width = colors.length): Pixels {
  return {
    width,
    height: colors.length / width,
    data: new Uint8ClampedArray(
      colors.flatMap(([r, g, b, a = 255]) => [r, g, b, a])
    ),
  };
}

describe("sRGB / Lab D65 conversion", () => {
  test("matches published primary-color reference values", () => {
    const references: [RGB, RGB][] = [
      [
        [255, 0, 0],
        [53.2408, 80.0925, 67.2032],
      ],
      [
        [0, 255, 0],
        [87.7347, -86.1827, 83.1793],
      ],
      [
        [0, 0, 255],
        [32.297, 79.1875, -107.8602],
      ],
      [
        [255, 255, 255],
        [100, 0, 0],
      ],
      [
        [0, 0, 0],
        [0, 0, 0],
      ],
    ];
    for (const [rgb, expected] of references) {
      const lab = rgbToLab(...rgb);
      expect(lab.l).toBeCloseTo(expected[0], 3);
      expect(lab.a).toBeCloseTo(expected[1], 3);
      expect(lab.b).toBeCloseTo(expected[2], 3);
      expect(labToRgb(lab)).toEqual(rgb);
    }
  });

  test("grayscale preserves luminance ordering rather than averaging RGB", () => {
    expect(grayChannel(0, 255, 0)).toBeGreaterThan(grayChannel(255, 0, 0));
    expect(grayChannel(255, 0, 0)).toBeGreaterThan(grayChannel(0, 0, 255));
    expect(grayChannel(128, 128, 128)).toBe(128);
  });
});

describe("color analysis", () => {
  test("separates area dominant from chromatic dominant using the same denominator", () => {
    const image = pixels([
      ...Array.from({ length: 70 }, () => [0, 0, 0]),
      ...Array.from({ length: 25 }, () => [255, 0, 0]),
      ...Array.from({ length: 5 }, () => [217, 161, 122]),
    ]);
    const result = analyzePixels(image, DEFAULT_SETTINGS);
    expect(result.palette[0].hex).toBe("#000000");
    expect(result.palette[0].percentage).toBeCloseTo(70);
    expect(result.chromaticPalette[0].hex).toBe("#FF0000");
    expect(result.chromaticPalette[0].percentage).toBeCloseTo(25);
    expect(result.chromaticPercentage).toBeCloseTo(30);
    expect(result.highChromaPercentage).toBeCloseTo(25);
    expect(
      result.palette.reduce((sum, color) => sum + color.percentage, 0)
    ).toBeCloseTo(100);
    expect(
      result.chromaticPalette.reduce((sum, color) => sum + color.percentage, 0)
    ).toBeCloseTo(30);
    expect(
      result.hueHistogram.reduce((sum, value) => sum + value, 0)
    ).toBeCloseTo(100);
    expect(
      result.lightness.histogram.reduce((sum, value) => sum + value, 0)
    ).toBeCloseTo(100);
  });

  test("excludes transparent RGB and weights partial alpha without compositing a background", () => {
    const result = analyzePixels(
      pixels([
        [255, 0, 0, 255],
        [0, 0, 0, 255],
        [0, 0, 255, 0],
        [255, 255, 255, 128],
      ]),
      DEFAULT_SETTINGS
    );
    expect(result.palette.map((color) => color.hex).sort()).toEqual([
      "#000000",
      "#FF0000",
      "#FFFFFF",
    ]);
    expect(result.effectivePixels).toBeCloseTo(2 + 128 / 255);
    expect(result.chromaticPercentage).toBeCloseTo(100 / (2 + 128 / 255));
  });

  test("monochrome images have no invented colors or chromatic dominant", () => {
    const result = analyzePixels(
      pixels([
        [128, 128, 128],
        [128, 128, 128],
      ]),
      DEFAULT_SETTINGS
    );
    expect(result.palette).toHaveLength(1);
    expect(result.palette[0].hex).toBe("#808080");
    expect(result.palette[0].percentage).toBe(100);
    expect(result.chromaticPalette).toEqual([]);
    expect(result.chromaticPercentage).toBe(0);
  });

  test("fully transparent selections produce finite empty results", () => {
    const result = analyzePixels(pixels([[255, 0, 0, 0]]), DEFAULT_SETTINGS);
    expect(result.effectivePixels).toBe(0);
    expect(result.palette).toEqual([]);
    expect(JSON.stringify(result)).not.toContain("null");
    expect(result.lightness.mean).toBe(0);
  });

  test("normalizes ROI coordinates independently of the full-image analysis", () => {
    const image = pixels(
      [
        [0, 0, 0],
        [0, 0, 0],
        [255, 0, 0],
        [255, 0, 0],
      ],
      2
    );
    const full = analyzePixels(image, DEFAULT_SETTINGS);
    const region = analyzePixels(image, DEFAULT_SETTINGS, {
      x: 0,
      y: 0.5,
      width: 1,
      height: 0.5,
    });
    expect(full.chromaticPercentage).toBe(50);
    expect(region.chromaticPercentage).toBe(100);
    expect(region.sampledPixels).toBe(2);
    expect(region.palette[0].hex).toBe("#FF0000");
  });

  test("color counts affect the palette, not measured pixel statistics", () => {
    const image = pixels(
      Array.from({ length: 256 }, (_, i) => [i, 255 - i, (i * 7) % 256])
    );
    const three = analyzePixels(image, { ...DEFAULT_SETTINGS, colors: 3 });
    const twelve = analyzePixels(image, { ...DEFAULT_SETTINGS, colors: 12 });
    expect(three.palette.length).toBeLessThanOrEqual(3);
    expect(twelve.palette.length).toBeLessThanOrEqual(12);
    expect(three.highChromaPercentage).toBe(twelve.highChromaPercentage);
    expect(three.lightness).toEqual(twelve.lightness);
    expect(three).toEqual(
      analyzePixels(image, { ...DEFAULT_SETTINGS, colors: 3 })
    );
  });

  test("threshold changes affect pixel classification without omitting pixels from the full palette", () => {
    const image = pixels([
      [160, 130, 130],
      [128, 128, 128],
    ]);
    const low = analyzePixels(image, { ...DEFAULT_SETTINGS, neutralChroma: 4 });
    const high = analyzePixels(image, {
      ...DEFAULT_SETTINGS,
      neutralChroma: 30,
    });
    expect(low.chromaticPercentage).toBe(50);
    expect(high.chromaticPercentage).toBe(0);
    expect(low.palette).toEqual(high.palette);
  });

  test("report retains settings and independent scopes without serializing image bytes or blob URLs", () => {
    const image = pixels([
      [255, 0, 0],
      [0, 0, 0],
    ]);
    const region = { x: 0, y: 0, width: 0.5, height: 1 };
    const report = createReportData(
      [
        {
          label: "B",
          source: {
            ...image,
            id: "test",
            name: "test.png",
            originalWidth: 2,
            originalHeight: 1,
            url: "blob:private-image",
          },
          region,
          result: {
            full: analyzePixels(image, DEFAULT_SETTINGS),
            region: analyzePixels(image, DEFAULT_SETTINGS, region),
          },
        },
      ],
      DEFAULT_SETTINGS,
      true
    );
    expect(report.images[0].full.chromaticPercentage).toBe(50);
    expect(report.images[0].region?.chromaticPercentage).toBe(100);
    expect(report.images[0].selection).toEqual(region);
    expect(report.images[0].label).toBe("B");
    expect(report.settings.highChroma).toBe(60);
    expect(JSON.stringify(report)).not.toContain("blob:private-image");
    expect(JSON.stringify(report)).not.toContain('"data"');
  });
});
