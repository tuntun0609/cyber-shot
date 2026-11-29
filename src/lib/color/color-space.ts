import type { Lab, RGB } from "./types";

const DELTA = 6 / 29;
const WHITE = { x: 0.950_47, y: 1, z: 1.088_83 };

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function linearize(value: number): number {
  const channel = value / 255;
  return channel <= 0.040_45
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

const LINEAR_RGB = Array.from({ length: 256 }, (_, i) => linearize(i));

export function encodeSrgb(value: number): number {
  const encoded =
    value <= 0.003_130_8
      ? 12.92 * value
      : 1.055 * Math.max(0, value) ** (1 / 2.4) - 0.055;
  return Math.round(clamp(encoded) * 255);
}

function labCurve(value: number): number {
  return value > DELTA ** 3
    ? Math.cbrt(value)
    : value / (3 * DELTA ** 2) + 4 / 29;
}

function inverseLabCurve(value: number): number {
  return value > DELTA ? value ** 3 : 3 * DELTA ** 2 * (value - 4 / 29);
}

/** IEC sRGB → CIE Lab, D65 white; no chromatic adaptation to D50. */
export function rgbToLab(r: number, g: number, b: number): Lab {
  const red = LINEAR_RGB[Math.round(r)];
  const green = LINEAR_RGB[Math.round(g)];
  const blue = LINEAR_RGB[Math.round(b)];
  const x = labCurve(
    (0.412_456_4 * red + 0.357_576_1 * green + 0.180_437_5 * blue) / WHITE.x
  );
  const y = labCurve(
    0.212_672_9 * red + 0.715_152_2 * green + 0.072_175 * blue
  );
  const z = labCurve(
    (0.019_333_9 * red + 0.119_192 * green + 0.950_304_1 * blue) / WHITE.z
  );
  return { l: Math.max(0, 116 * y - 16), a: 500 * (x - y), b: 200 * (y - z) };
}

export function labToRgb({ l, a, b }: Lab): RGB {
  const fy = (l + 16) / 116;
  const x = WHITE.x * inverseLabCurve(fy + a / 500);
  const y = WHITE.y * inverseLabCurve(fy);
  const z = WHITE.z * inverseLabCurve(fy - b / 200);
  return [
    encodeSrgb(3.240_454_2 * x - 1.537_138_5 * y - 0.498_531_4 * z),
    encodeSrgb(-0.969_266 * x + 1.876_010_8 * y + 0.041_556 * z),
    encodeSrgb(0.055_643_4 * x - 0.204_025_9 * y + 1.057_225_2 * z),
  ];
}

export function rgbToHex(rgb: RGB): string {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

export function chroma(lab: Lab): number {
  return Math.hypot(lab.a, lab.b);
}

export function hue(lab: Lab): number {
  return (Math.atan2(lab.b, lab.a) * (180 / Math.PI) + 360) % 360;
}

export function labDistanceSquared(first: Lab, second: Lab): number {
  return (
    (first.l - second.l) ** 2 +
    (first.a - second.a) ** 2 +
    (first.b - second.b) ** 2
  );
}

export function grayChannel(r: number, g: number, b: number): number {
  return encodeSrgb(
    0.212_672_9 * LINEAR_RGB[r] +
      0.715_152_2 * LINEAR_RGB[g] +
      0.072_175 * LINEAR_RGB[b]
  );
}
