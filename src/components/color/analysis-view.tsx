import { CheckIcon, CopyIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { useCopy } from "@/components/catalog/copy-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { explanations, percent } from "@/lib/color/presentation";
import type {
  AnalysisSettings,
  ColorAnalysis,
  PaletteColor,
  Region,
  SourceImage,
} from "@/lib/color/types";
import { cn } from "@/lib/utils";
import { ChromaWheel, GrayPreview, LightnessChart } from "./charts";

const TRANSPARENT_MESSAGE =
  "当前范围完全透明，没有可分析的颜色。请选择其他图片或调整框选区域。";

export function TransparentNotice() {
  return (
    <div className="bg-muted/45 ring-foreground/6 text-muted-foreground rounded-2xl px-4 py-6 text-center text-sm ring-1">
      {TRANSPARENT_MESSAGE}
    </div>
  );
}

export function MetricsStrip({
  analysis,
  settings,
}: {
  analysis: ColorAnalysis;
  settings: AnalysisSettings;
}) {
  if (!analysis.effectivePixels) {
    return null;
  }
  const items = [
    [
      "有彩像素",
      percent(analysis.chromaticPercentage),
      `C* ≥ ${settings.neutralChroma}`,
    ],
    [
      "高彩度像素",
      percent(analysis.highChromaPercentage),
      `C* > ${settings.highChroma}`,
    ],
    ["平均明度", analysis.lightness.mean.toFixed(1), "L* · 0–100"],
    [
      "明度区间",
      `${analysis.lightness.p05}–${analysis.lightness.p95}`,
      "中间 90% 像素",
    ],
  ];
  return (
    <section
      aria-label="关键指标"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
    >
      {items.map(([label, value, detail]) => (
        <dl
          className="bg-card ring-foreground/8 rounded-2xl p-3 ring-1"
          key={label}
        >
          <dt className="text-muted-foreground text-xs">{label}</dt>
          <dd className="mt-1 text-lg font-semibold tracking-tight tabular-nums">
            {value}
          </dd>
          <dd className="text-muted-foreground mt-0.5 text-xs">{detail}</dd>
        </dl>
      ))}
    </section>
  );
}

function PaletteModeButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <Button
      aria-pressed={active}
      className={
        active
          ? "bg-background text-foreground ring-foreground/10 hover:bg-background dark:bg-accent dark:hover:bg-accent shadow-xs ring-1"
          : "text-muted-foreground hover:text-foreground"
      }
      disabled={disabled}
      onClick={onClick}
      size="xs"
      variant="ghost"
    >
      {children}
    </Button>
  );
}

function ColorSwatch({
  color,
  hovered,
  onHover,
}: {
  color: PaletteColor;
  hovered: boolean;
  onHover: (hex: string | null) => void;
}) {
  const { copy } = useCopy();
  const copyColor = useCallback(() => copy(color.hex), [copy, color.hex]);
  const activateHover = useCallback(
    () => onHover(color.hex),
    [onHover, color.hex]
  );
  const clearHover = useCallback(() => onHover(null), [onHover]);
  return (
    <button
      aria-label={`复制 ${color.hex}，面积占比 ${percent(color.percentage)}`}
      className={cn(
        "hover:bg-muted flex w-full items-center gap-2 rounded-xl p-1.5 text-left transition-all focus-visible:outline-2",
        hovered && "bg-muted ring-foreground/15 ring-1"
      )}
      onBlur={clearHover}
      onClick={copyColor}
      onFocus={activateHover}
      onMouseEnter={activateHover}
      onMouseLeave={clearHover}
      type="button"
    >
      <span
        aria-hidden
        className="ring-foreground/10 size-8 shrink-0 rounded-lg ring-1"
        style={{ backgroundColor: color.hex }}
      />
      <span className="min-w-0 text-xs tabular-nums">
        <span className="block font-medium">{color.hex}</span>
        <span className="text-muted-foreground">
          {percent(color.percentage)}
        </span>
      </span>
    </button>
  );
}

function ColorBandSegment({
  color,
  active,
  dimmed,
  onHover,
}: {
  color: PaletteColor;
  active: boolean;
  dimmed: boolean;
  onHover: (hex: string | null) => void;
}) {
  const { copy } = useCopy();
  const copyColor = useCallback(() => copy(color.hex), [copy, color.hex]);
  const activateHover = useCallback(
    () => onHover(color.hex),
    [onHover, color.hex]
  );
  const clearHover = useCallback(() => onHover(null), [onHover]);
  return (
    <button
      aria-label={`复制 ${color.hex}，占比 ${percent(color.percentage)}`}
      className={cn(
        "h-full min-w-1 transition-opacity focus-visible:outline-2 focus-visible:-outline-offset-2",
        dimmed && "opacity-35",
        active && "ring-foreground relative z-10 ring-2 ring-inset"
      )}
      onBlur={clearHover}
      onClick={copyColor}
      onFocus={activateHover}
      onMouseEnter={activateHover}
      onMouseLeave={clearHover}
      style={{
        backgroundColor: color.hex,
        width: `${color.percentage}%`,
      }}
      type="button"
    />
  );
}

export function ColorSection({
  analysis,
  settings,
  compact = false,
}: {
  analysis: ColorAnalysis;
  settings: AnalysisSettings;
  compact?: boolean;
}) {
  const { copy, copied } = useCopy();
  const [paletteMode, setPaletteMode] = useState<"area" | "chromatic">("area");
  const [hoveredHex, setHoveredHex] = useState<string | null>(null);
  const activeMode =
    paletteMode === "chromatic" && analysis.chromaticPalette.length > 0
      ? "chromatic"
      : "area";
  const colors =
    activeMode === "area" ? analysis.palette : analysis.chromaticPalette;
  const copyPalette = useCallback(
    () => copy(colors.map((color) => color.hex).join(", ")),
    [colors, copy]
  );
  const chooseArea = useCallback(() => setPaletteMode("area"), []);
  const chooseChromatic = useCallback(() => setPaletteMode("chromatic"), []);
  const total = colors.reduce((sum, color) => sum + color.percentage, 0);

  if (!analysis.effectivePixels) {
    return (
      <section
        aria-label="色彩分布"
        className="bg-card ring-foreground/8 space-y-4 rounded-2xl p-4 ring-1 sm:p-5"
      >
        <h2 className="text-base font-semibold tracking-tight">色彩分布</h2>
        <TransparentNotice />
      </section>
    );
  }

  return (
    <section
      aria-label="色彩分布"
      className="bg-card ring-foreground/8 space-y-4 rounded-2xl p-4 ring-1 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">色彩分布</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="bg-muted flex gap-0.5 rounded-full p-0.5">
            <PaletteModeButton
              active={activeMode === "area"}
              onClick={chooseArea}
            >
              面积色板
            </PaletteModeButton>
            <PaletteModeButton
              active={activeMode === "chromatic"}
              disabled={!analysis.chromaticPalette.length}
              onClick={chooseChromatic}
            >
              有彩色板
            </PaletteModeButton>
          </div>
          <Button
            disabled={!colors.length}
            onClick={copyPalette}
            size="xs"
            variant="ghost"
          >
            {copied ? <CheckIcon /> : <CopyIcon />} 复制全部
          </Button>
        </div>
      </div>
      {colors.length ? (
        <div className="ring-foreground/10 bg-muted/60 flex h-7 w-full overflow-hidden rounded-xl ring-1">
          {colors.map((color) => (
            <ColorBandSegment
              active={hoveredHex === color.hex}
              color={color}
              dimmed={Boolean(hoveredHex && hoveredHex !== color.hex)}
              key={color.hex}
              onHover={setHoveredHex}
            />
          ))}
        </div>
      ) : (
        <p className="bg-muted text-muted-foreground rounded-xl px-3 py-4 text-center text-sm">
          当前阈值下没有明显有彩颜色，可切换面积色板或调低有彩阈值。
        </p>
      )}
      <div
        className={cn(
          "grid items-start gap-6",
          compact
            ? "2xl:grid-cols-[minmax(0,1fr)_250px]"
            : "md:grid-cols-[minmax(0,1fr)_270px] xl:grid-cols-[minmax(0,1.15fr)_300px]"
        )}
      >
        <div className="min-w-0 space-y-3">
          <ul
            className={cn(
              "grid gap-1",
              compact
                ? "grid-cols-2 sm:grid-cols-3"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3"
            )}
          >
            {colors.map((color) => (
              <li key={color.hex}>
                <ColorSwatch
                  color={color}
                  hovered={hoveredHex === color.hex}
                  onHover={setHoveredHex}
                />
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {activeMode === "chromatic"
              ? `有彩颜色（C* ≥ ${settings.neutralChroma}）合计占 ${percent(total)}；色带留白为低彩度或中性色区域。`
              : "两组占比均以当前范围内的全部有效像素为分母。"}
          </p>
        </div>
        <ChromaWheel
          activeHex={hoveredHex}
          colors={colors}
          onHoverHex={setHoveredHex}
        />
      </div>
    </section>
  );
}

export function LightnessSection({
  analysis,
  source,
  region,
  compact = false,
}: {
  analysis: ColorAnalysis;
  source: SourceImage;
  region: Region | null;
  compact?: boolean;
}) {
  if (!analysis.effectivePixels) {
    return (
      <section
        aria-label="明暗结构"
        className="bg-card ring-foreground/8 space-y-4 rounded-2xl p-4 ring-1 sm:p-5"
      >
        <h2 className="text-base font-semibold tracking-tight">明暗结构</h2>
        <TransparentNotice />
      </section>
    );
  }
  return (
    <section
      aria-label="明暗结构"
      className="bg-card ring-foreground/8 space-y-4 rounded-2xl p-4 ring-1 sm:p-5"
    >
      <h2 className="text-base font-semibold tracking-tight">明暗结构</h2>
      <div
        className={cn(
          "grid items-start gap-5",
          compact
            ? "sm:grid-cols-[180px_minmax(0,1fr)]"
            : "md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)]"
        )}
      >
        <GrayPreview region={region} source={source} />
        <LightnessChart analysis={analysis} />
      </div>
    </section>
  );
}

export function NotesSection({
  analysis,
  settings,
  portrait,
  selected,
  compact = false,
}: {
  analysis: ColorAnalysis;
  settings: AnalysisSettings;
  portrait: boolean;
  selected: boolean;
  compact?: boolean;
}) {
  return (
    <section
      aria-label="分析解读"
      className="bg-card ring-foreground/8 space-y-3 rounded-2xl p-4 ring-1 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">分析解读</h2>
        {!!portrait && <Badge variant="secondary">人像视角</Badge>}
      </div>
      <div
        className={cn(
          "grid gap-3",
          compact ? "xl:grid-cols-2" : "sm:grid-cols-2"
        )}
      >
        {explanations(analysis, settings, portrait, selected).map((item) => (
          <article
            className={cn(
              "bg-muted/55 ring-foreground/6 space-y-1.5 rounded-xl p-3 ring-1",
              item.title.startsWith("人像观察") && "bg-muted ring-foreground/15"
            )}
            key={item.title}
          >
            <h3 className="text-sm font-medium">{item.title}</h3>
            <p className="text-muted-foreground text-xs leading-relaxed">
              {item.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
