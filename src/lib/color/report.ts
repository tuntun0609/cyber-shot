import { canvasBlob, canvasContext, previewCanvas } from "./image";
import {
  explanations,
  percent,
  WHEEL_COLORS,
  WHEEL_MAX_CHROMA,
  WHEEL_RADIUS,
  WHEEL_RINGS,
  wheelPoint,
} from "./presentation";
import type {
  AnalysisResult,
  AnalysisSettings,
  ColorAnalysis,
  PaletteColor,
  Region,
  SourceImage,
} from "./types";

export interface ReportItem {
  label: "A" | "B";
  region: Region | null;
  result: AnalysisResult;
  source: SourceImage;
}

const INK = "#17181A";
const MUTED = "#6F6E68";
const BORDER = "#E3E3DF";
const PAPER = "#FFFFFF";
const SURFACE = "#F7F7F6";
const FONT = '"PingFang SC", "Microsoft YaHei", sans-serif';
const COLUMN_WIDTH = 680;

export function createReportData(
  items: ReportItem[],
  settings: AnalysisSettings,
  portrait: boolean
) {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    mode: portrait ? "portrait" : "general",
    settings,
    method: {
      colorSpace: "sRGB → CIE Lab (D65)",
      palette: "5-bit RGB bins, deterministic alpha-weighted Lab k-means",
      palettePercentageDenominator: "all alpha-weighted pixels in scope",
      chromaticPalette: "cluster pixels with C* >= neutralChroma separately",
      hueHistogram: "12 bins of 30 degrees, percentage of chromatic pixels",
      transparency: "zero alpha excluded; other pixels weighted by alpha",
      sampling:
        "browser sRGB canvas, oriented image, long edge at most 1280 px",
      lightnessPercentiles:
        "alpha-weighted, 1 L* bins, 5th and 95th percentile",
      grayscale: "linear-luminance grayscale at 400 px long edge",
      regionCoordinates: "normalized coordinates of the oriented image",
    },
    images: items.map(({ label, source, region, result }) => ({
      label,
      name: source.name,
      original: { width: source.originalWidth, height: source.originalHeight },
      analyzed: { width: source.width, height: source.height },
      selection: region,
      ...result,
      explanations: {
        full: explanations(result.full, settings, portrait, false),
        region: result.region
          ? explanations(result.region, settings, portrait, true)
          : null,
      },
    })),
  };
}

function text(
  ctx: CanvasRenderingContext2D,
  content: string,
  x: number,
  y: number,
  size = 14,
  color = INK,
  bold = false
) {
  ctx.font = `${bold ? 600 : 400} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.fillText(content, x, y);
}

function wrappedText(
  ctx: CanvasRenderingContext2D,
  content: string,
  x: number,
  y: number,
  width: number,
  size = 13,
  color = MUTED
) {
  ctx.font = `400 ${size}px ${FONT}`;
  ctx.fillStyle = color;
  let line = "";
  let baseline = y;
  for (const character of content) {
    if (ctx.measureText(line + character).width > width) {
      ctx.fillText(line, x, baseline);
      baseline += size * 1.6;
      line = "";
    }
    line += character;
  }
  ctx.fillText(line, x, baseline);
  return baseline + size * 1.6;
}

function drawPalette(
  ctx: CanvasRenderingContext2D,
  colors: PaletteColor[],
  x: number,
  y: number,
  width: number
): number {
  if (!colors.length) {
    text(ctx, "无明显有彩主色", x, y + 18, 13, MUTED);
    return y + 40;
  }
  const cell = width / 6;
  for (let i = 0; i < colors.length; i += 1) {
    const color = colors[i];
    const left = x + (i % 6) * cell;
    const top = y + Math.floor(i / 6) * 92;
    ctx.fillStyle = color.hex;
    ctx.fillRect(left, top, cell - 10, 35);
    ctx.strokeStyle = BORDER;
    ctx.strokeRect(left, top, cell - 10, 35);
    text(ctx, color.hex, left, top + 55, 12);
    text(ctx, percent(color.percentage), left, top + 73, 12, MUTED);
  }
  return y + Math.ceil(colors.length / 6) * 92;
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  analysis: ColorAnalysis,
  x: number,
  y: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1;
  for (const value of WHEEL_RINGS) {
    ctx.beginPath();
    ctx.arc(
      160,
      160,
      (value / WHEEL_MAX_CHROMA) * WHEEL_RADIUS,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    text(
      ctx,
      String(value),
      162 + (value / WHEEL_MAX_CHROMA) * WHEEL_RADIUS - 16,
      154,
      9,
      MUTED
    );
  }
  WHEEL_COLORS.forEach((color, i) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.arc(160, 160, 134, -((i + 1) * Math.PI) / 60, -(i * Math.PI) / 60);
    ctx.stroke();
  });
  text(ctx, "+b* 黄", 140, 14, 10, MUTED);
  text(ctx, "−b* 蓝", 140, 315, 10, MUTED);
  text(ctx, "−a* 绿", 0, 309, 10, MUTED);
  text(ctx, "+a* 红", 277, 309, 10, MUTED);
  for (const color of analysis.palette) {
    const point = wheelPoint(color);
    ctx.beginPath();
    ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
    ctx.fillStyle = color.hex;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDistribution(
  ctx: CanvasRenderingContext2D,
  analysis: ColorAnalysis,
  settings: AnalysisSettings,
  x: number,
  y: number,
  width: number
) {
  text(ctx, "明度分布 · L*", x, y, 15, INK, true);
  const max = Math.max(1, ...analysis.lightness.histogram);
  analysis.lightness.histogram.forEach((value, i) => {
    const height = (value / max) * 80;
    ctx.fillStyle = MUTED;
    ctx.fillRect(
      x + (i * width) / 10,
      y + 100 - height,
      width / 10 - 5,
      height
    );
  });
  text(ctx, "0 暗", x, y + 120, 11, MUTED);
  text(ctx, "亮 100", x + width - 40, y + 120, 11, MUTED);
  const rows = [
    `暗 / 中 / 亮：${percent(analysis.lightness.darkPercentage)} / ${percent(analysis.lightness.midPercentage)} / ${percent(analysis.lightness.lightPercentage)}`,
    `有彩像素 C* ≥ ${settings.neutralChroma}：${percent(analysis.chromaticPercentage)}`,
    `高彩度 C* > ${settings.highChroma}：${percent(analysis.highChromaPercentage)}`,
    `平均 L* ${analysis.lightness.mean.toFixed(1)} · 平均 C* ${analysis.meanChroma.toFixed(1)}`,
    `中间 90% 像素：L* ${analysis.lightness.p05}–${analysis.lightness.p95}`,
  ];
  rows.forEach((row, i) => {
    text(ctx, row, x, y + 158 + i * 27, 12);
  });
}

function drawPreviews(
  ctx: CanvasRenderingContext2D,
  item: ReportItem,
  region: Region | null,
  x: number,
  y: number,
  width: number
) {
  const cell = width / 2;
  const kinds = ["original", "gray"] as const;
  const labels = ["原图", "感知黑白"];
  kinds.forEach((kind, i) => {
    const preview = previewCanvas(item.source, region, kind);
    const ratio = Math.min((cell - 12) / preview.width, 210 / preview.height);
    const left = x + i * cell;
    ctx.fillStyle = SURFACE;
    ctx.fillRect(left, y, cell - 12, 210);
    ctx.drawImage(
      preview,
      left + (cell - 12 - preview.width * ratio) / 2,
      y + (210 - preview.height * ratio) / 2,
      preview.width * ratio,
      preview.height * ratio
    );
    text(ctx, labels[i], left, y + 232, 12, MUTED);
  });
}

function drawScope(
  ctx: CanvasRenderingContext2D,
  item: ReportItem,
  scope: "full" | "region",
  settings: AnalysisSettings,
  portrait: boolean,
  x: number,
  startY: number
): number {
  const analysis = item.result[scope];
  if (!analysis) {
    return startY;
  }
  const width = COLUMN_WIDTH - 40;
  const region = scope === "region" ? item.region : null;
  let y = startY;
  text(ctx, region ? "框选区域分析" : "全图分析", x, y, 19, INK, true);
  y += 26;
  if (region) {
    y = wrappedText(
      ctx,
      `选区 x ${percent(region.x * 100)} / y ${percent(region.y * 100)} / 宽 ${percent(region.width * 100)} / 高 ${percent(region.height * 100)}`,
      x,
      y,
      width
    );
  }
  drawPreviews(ctx, item, region, x, y, width);
  y += 270;
  if (!analysis.effectivePixels) {
    text(ctx, "当前范围完全透明，没有可分析的颜色。", x, y, 14, MUTED);
    return y + 50;
  }
  text(ctx, "面积主色 / 完整色板", x, y, 15, INK, true);
  y = drawPalette(ctx, analysis.palette, x, y + 18, width) + 15;
  text(
    ctx,
    `有彩主色 / 有彩色板（C* ≥ ${settings.neutralChroma}）`,
    x,
    y,
    15,
    INK,
    true
  );
  y = drawPalette(ctx, analysis.chromaticPalette, x, y + 18, width);
  text(ctx, "两组占比均以当前范围内全部有效像素为分母。", x, y + 4, 12, MUTED);
  y += 43;
  text(ctx, "Lab 色相与彩度 · 圆点面积表示占比", x, y, 14, INK, true);
  drawWheel(ctx, analysis, x, y + 14);
  drawDistribution(ctx, analysis, settings, x + 340, y + 30, width - 340);
  y += 355;
  for (const itemExplanation of explanations(
    analysis,
    settings,
    portrait,
    Boolean(region)
  )) {
    text(ctx, itemExplanation.title, x, y, 14, INK, true);
    y = wrappedText(ctx, itemExplanation.body, x, y + 23, width) + 20;
  }
  ctx.strokeStyle = BORDER;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();
  return y + 38;
}

async function pngReport(
  items: ReportItem[],
  settings: AnalysisSettings,
  portrait: boolean
): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = items.length * COLUMN_WIDTH + 40;
  canvas.height = items.some((item) => item.result.region) ? 3800 : 2100;
  const ctx = canvasContext(canvas);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  text(ctx, "cyber-shot / 色彩分析报告", 32, 48, 26, INK, true);
  text(
    ctx,
    `${portrait ? "人像模式" : "通用分析"} · sRGB / CIE Lab D65 · ${settings.colors} 个代表色 · 仅本地处理`,
    32,
    78,
    13,
    MUTED
  );
  text(
    ctx,
    "透明像素排除，半透明按 alpha 加权。长边最多 1280 px 采样；数据为估计值，非美感评分。",
    32,
    101,
    12,
    MUTED
  );
  let bottom = 0;
  items.forEach((item, index) => {
    const x = 32 + index * COLUMN_WIDTH;
    let y = wrappedText(
      ctx,
      `${item.label} · ${item.source.name}`,
      x,
      145,
      COLUMN_WIDTH - 45,
      17,
      INK
    );
    y = wrappedText(
      ctx,
      `原图 ${item.source.originalWidth} × ${item.source.originalHeight} / 分析 ${item.source.width} × ${item.source.height}`,
      x,
      y + 5,
      COLUMN_WIDTH - 45,
      12
    );
    y = drawScope(ctx, item, "full", settings, portrait, x, y + 26);
    y = drawScope(ctx, item, "region", settings, portrait, x, y + 10);
    bottom = Math.max(bottom, y);
  });
  const result = document.createElement("canvas");
  result.width = canvas.width;
  result.height = Math.min(canvas.height, Math.ceil(bottom + 55));
  const output = canvasContext(result);
  output.drawImage(canvas, 0, 0);
  text(
    output,
    "cyber-shot · /tools/color · 色板为近似聚类，完整参数与数值可另存 JSON。",
    32,
    result.height - 25,
    12,
    MUTED
  );
  return canvasBlob(result);
}

export async function downloadReport(
  format: "png" | "json",
  items: ReportItem[],
  settings: AnalysisSettings,
  portrait: boolean
) {
  const blob =
    format === "png"
      ? await pngReport(items, settings, portrait)
      : new Blob(
          [
            JSON.stringify(
              createReportData(items, settings, portrait),
              null,
              2
            ),
          ],
          {
            type: "application/json;charset=utf-8",
          }
        );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `cyber-shot-color-${Date.now()}.${format}`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
