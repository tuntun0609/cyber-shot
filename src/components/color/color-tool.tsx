import {
  ArrowDownToLineIcon,
  ChevronDownIcon,
  CircleHelpIcon,
  ImagePlusIcon,
  LoaderCircleIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
  UserRoundIcon,
} from "lucide-react";
import type { ChangeEvent } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { ReportItem } from "@/lib/color/report";
import { downloadReport } from "@/lib/color/report";
import type { AnalysisSettings } from "@/lib/color/types";
import { DEFAULT_SETTINGS } from "@/lib/color/types";
import { cn } from "@/lib/utils";
import {
  ColorSection,
  LightnessSection,
  MetricsStrip,
  NotesSection,
  TransparentNotice,
} from "./analysis-view";
import type { AnalysisScope } from "./image-workspace";
import { ImageCanvasPanel } from "./image-workspace";
import type { ColorImageState } from "./use-color-image";
import { useColorImage } from "./use-color-image";

function settingsChanged(settings: AnalysisSettings) {
  return (
    settings.colors !== DEFAULT_SETTINGS.colors ||
    settings.neutralChroma !== DEFAULT_SETTINGS.neutralChroma ||
    settings.highChroma !== DEFAULT_SETTINGS.highChroma
  );
}

function HelpContent() {
  return (
    <div className="space-y-5 text-sm leading-relaxed">
      <section className="space-y-2">
        <h3 className="font-medium">分析方法与结果边界</h3>
        <p className="text-muted-foreground">
          使用浏览器转换后的 sRGB 像素，按 D65 白点计算 CIE
          Lab。图片自动校正方向，长边最多 1280
          px；缩小采样会影响细小色块的占比。色板以 Lab
          距离进行确定性聚类，数量是上限，代表色和占比均为估计值。
        </p>
        <p className="text-muted-foreground">
          全透明像素排除，半透明像素按 alpha
          加权，不把预览底色算入图片。有彩像素单独聚类，肤色与米色不会自动排除。明度范围与色相集中程度不能直接衡量美感；可切换到感知黑白视图人工观察明暗空间组织。
        </p>
        <p className="text-muted-foreground">
          图片不上传、不写入浏览器历史存储；刷新后需要重新导入。PNG 与 JSON
          报告包含当前可见图片的全图结果和已有框选结果。每张图片最多 20 MB、4000
          万像素，动态图仅分析解码得到的首帧。
        </p>
      </section>
      <section className="space-y-2">
        <h3 className="font-medium">局部框选键盘快捷键</h3>
        <ul className="text-muted-foreground list-disc space-y-1 pl-5">
          <li>Enter / Space：选择中央区域</li>
          <li>方向键：移动选区</li>
          <li>Shift + 方向键：调整选区大小</li>
          <li>Esc：清除选区</li>
        </ul>
      </section>
    </div>
  );
}

function HelpDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>分析方法与快捷键</DialogTitle>
          <DialogDescription>
            色彩分析在浏览器本地完成，结果为辅助观察的估计值。
          </DialogDescription>
        </DialogHeader>
        <HelpContent />
      </DialogContent>
    </Dialog>
  );
}

function SettingsPopover({
  settings,
  onChange,
}: {
  settings: AnalysisSettings;
  onChange: (settings: AnalysisSettings) => void;
}) {
  const prefix = useId();
  const changed = settingsChanged(settings);
  const handleSettingChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onChange({
        ...settings,
        [event.currentTarget.name]: Number(event.currentTarget.value),
      });
    },
    [settings, onChange]
  );
  const resetSettings = useCallback(
    () => onChange(DEFAULT_SETTINGS),
    [onChange]
  );
  const fields = [
    {
      key: "colors",
      label: "代表色",
      min: 3,
      max: 12,
      note: "近似颜色合并；单色图可少于设定数量。",
    },
    {
      key: "neutralChroma",
      label: "有彩阈值 C*",
      min: 4,
      max: 30,
      note: "低于此值的像素归入低彩度范围。",
    },
    {
      key: "highChroma",
      label: "高彩阈值 C*",
      min: 35,
      max: 100,
      note: "严格高于此值才计入高彩度占比。",
    },
  ] as const;
  return (
    <Popover>
      <PopoverTrigger
        render={<Button aria-label="分析参数" size="sm" variant="outline" />}
      >
        <SlidersHorizontalIcon /> 参数
        {!!changed && (
          <span aria-hidden className="bg-primary size-1.5 rounded-full" />
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">分析参数</h2>
          <Button onClick={resetSettings} size="xs" variant="ghost">
            <RotateCcwIcon /> 恢复默认
          </Button>
        </div>
        <fieldset aria-label="分析参数，双图共用" className="space-y-3">
          {fields.map((field) => (
            <div className="min-w-0" key={field.key}>
              <label
                className="flex items-center justify-between gap-2 text-xs font-medium"
                htmlFor={`${prefix}-${field.key}`}
              >
                {field.label}{" "}
                <span className="tabular-nums">{settings[field.key]}</span>
              </label>
              <input
                className="accent-primary mt-1 block h-6 w-full cursor-pointer"
                id={`${prefix}-${field.key}`}
                max={field.max}
                min={field.min}
                name={field.key}
                onChange={handleSettingChange}
                step={1}
                type="range"
                value={settings[field.key]}
              />
              <p className="text-muted-foreground text-xs">{field.note}</p>
            </div>
          ))}
        </fieldset>
      </PopoverContent>
    </Popover>
  );
}

function EmptyState({
  firstError,
  onFiles,
  onCompare,
}: {
  firstError: string | null;
  onFiles: (files: File[]) => void;
  onCompare: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const chooseFile = useCallback(() => inputRef.current?.click(), []);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onFiles(Array.from(event.target.files ?? []));
      event.target.value = "";
    },
    [onFiles]
  );
  useEffect(() => {
    const element = dropRef.current;
    if (!element) {
      return;
    }
    const over = (event: DragEvent) => {
      event.preventDefault();
      setDragging(true);
    };
    const leave = (event: DragEvent) => {
      if (
        !(
          event.relatedTarget instanceof Node &&
          element.contains(event.relatedTarget)
        )
      ) {
        setDragging(false);
      }
    };
    const drop = (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      onFiles(Array.from(event.dataTransfer?.files ?? []));
    };
    element.addEventListener("dragover", over);
    element.addEventListener("dragleave", leave);
    element.addEventListener("drop", drop);
    return () => {
      element.removeEventListener("dragover", over);
      element.removeEventListener("dragleave", leave);
      element.removeEventListener("drop", drop);
    };
  }, [onFiles]);

  return (
    <main className="mx-auto flex min-h-[calc(100svh-12rem)] max-w-3xl flex-col items-center justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">色彩分析</h1>
        <p className="text-muted-foreground mt-2">
          在浏览器本地提取主色、分析 CIE Lab 色相与明暗结构
        </p>
      </div>
      <div
        className={cn(
          "bg-card ring-foreground/8 w-full rounded-3xl p-3 ring-1 transition-shadow",
          dragging && "ring-foreground/40 ring-2"
        )}
        ref={dropRef}
      >
        <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed px-6 py-10 text-center">
          <span className="bg-muted text-muted-foreground grid size-14 place-items-center rounded-2xl">
            <ImagePlusIcon className="size-7" />
          </span>
          <div>
            <p className="font-medium">拖入图片、点击选择，或直接粘贴</p>
            <p className="text-muted-foreground mt-1 text-sm">
              一次拖入两张图片可自动进入双图对照
            </p>
          </div>
          {!!firstError && (
            <p className="text-destructive text-sm" role="alert">
              {firstError}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={chooseFile} size="lg">
              <ImagePlusIcon /> 选择图片
            </Button>
            <Button onClick={onCompare} size="lg" variant="outline">
              双图对照
            </Button>
          </div>
        </div>
      </div>
      <input
        accept="image/jpeg,image/png,image/webp"
        aria-label="选择图片"
        className="sr-only"
        multiple
        onChange={handleFileChange}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      <p className="text-muted-foreground mt-5 text-center text-xs">
        JPG / PNG / WebP · 单张最大 20 MB · 图片仅在本机处理 ·{" "}
        <button
          className="hover:text-foreground underline underline-offset-3"
          onClick={openHelp}
          type="button"
        >
          分析方法与快捷键
        </button>
      </p>
      <HelpDialog onOpenChange={setHelpOpen} open={helpOpen} />
    </main>
  );
}

function scopeData(image: ColorImageState, scope: AnalysisScope) {
  const selected = scope === "region" && Boolean(image.region);
  return {
    analysis: selected ? image.result?.region : image.result?.full,
    region: selected ? image.region : null,
    selected,
  };
}

function ModuleShell({
  label,
  title,
  children,
}: {
  label?: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-2">
      {!!label && (
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
          <span className="bg-muted text-foreground grid size-5 place-items-center rounded-full text-[10px]">
            {label}
          </span>
          {title}
        </p>
      )}
      {children}
    </div>
  );
}

function Placeholder({ text = "导入图片后显示对应分析" }: { text?: string }) {
  return (
    <div className="bg-muted/40 ring-foreground/6 text-muted-foreground flex min-h-28 items-center justify-center rounded-2xl px-4 text-center text-sm ring-1">
      {text}
    </div>
  );
}

function BusyBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "bg-muted/55 flex min-h-28 animate-pulse items-center justify-center rounded-2xl",
        className
      )}
      role="status"
    >
      <span className="sr-only">正在更新分析</span>
    </div>
  );
}

function MetricsFor({
  image,
  scope,
  settings,
}: {
  image: ColorImageState;
  scope: AnalysisScope;
  settings: AnalysisSettings;
}) {
  const { analysis } = scopeData(image, scope);
  if (!image.source) {
    return <Placeholder />;
  }
  if (image.busy || !analysis) {
    return <BusyBlock />;
  }
  if (!analysis.effectivePixels) {
    return <TransparentNotice />;
  }
  return <MetricsStrip analysis={analysis} settings={settings} />;
}

function ColorFor({
  image,
  scope,
  settings,
  compact,
}: {
  image: ColorImageState;
  scope: AnalysisScope;
  settings: AnalysisSettings;
  compact?: boolean;
}) {
  const { analysis } = scopeData(image, scope);
  if (!image.source) {
    return <Placeholder />;
  }
  if (image.busy || !analysis) {
    return <BusyBlock className="min-h-96" />;
  }
  return (
    <ColorSection analysis={analysis} compact={compact} settings={settings} />
  );
}

function LightnessFor({
  image,
  scope,
  compact,
}: {
  image: ColorImageState;
  scope: AnalysisScope;
  compact?: boolean;
}) {
  const { analysis, region } = scopeData(image, scope);
  if (!image.source) {
    return <Placeholder />;
  }
  if (image.busy || !analysis) {
    return <BusyBlock className="min-h-64" />;
  }
  return (
    <LightnessSection
      analysis={analysis}
      compact={compact}
      region={region}
      source={image.source}
    />
  );
}

function NotesFor({
  image,
  scope,
  settings,
  portrait,
  compact,
}: {
  image: ColorImageState;
  scope: AnalysisScope;
  settings: AnalysisSettings;
  portrait: boolean;
  compact?: boolean;
}) {
  const { analysis, selected } = scopeData(image, scope);
  if (!image.source) {
    return <Placeholder />;
  }
  if (image.busy || !analysis) {
    return <BusyBlock className="min-h-52" />;
  }
  return (
    <NotesSection
      analysis={analysis}
      compact={compact}
      portrait={portrait}
      selected={selected}
      settings={settings}
    />
  );
}

function SingleAnalysisColumn({
  image,
  scope,
  settings,
  portrait,
}: {
  image: ColorImageState;
  scope: AnalysisScope;
  settings: AnalysisSettings;
  portrait: boolean;
}) {
  const { analysis } = scopeData(image, scope);
  if (image.source && !image.busy && analysis && !analysis.effectivePixels) {
    return <TransparentNotice />;
  }
  return (
    <>
      <MetricsFor image={image} scope={scope} settings={settings} />
      <ColorFor image={image} scope={scope} settings={settings} />
      <LightnessFor image={image} scope={scope} />
      <NotesFor
        image={image}
        portrait={portrait}
        scope={scope}
        settings={settings}
      />
    </>
  );
}

function CompareRow({
  title,
  first,
  second,
}: {
  title: string;
  first: React.ReactNode;
  second: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="grid items-stretch gap-4 lg:grid-cols-2"
    >
      <ModuleShell label="A" title={title}>
        {first}
      </ModuleShell>
      <ModuleShell label="B" title={title}>
        {second}
      </ModuleShell>
    </section>
  );
}

export function ColorTool() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [compare, setCompare] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [pasteTarget, setPasteTarget] = useState<"a" | "b">("a");
  const [firstScope, setFirstScope] = useState<AnalysisScope>("full");
  const [secondScope, setSecondScope] = useState<AnalysisScope>("full");
  const [exporting, setExporting] = useState<"png" | "json" | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const first = useColorImage(settings);
  const second = useColorImage(settings);
  const activateFirst = useCallback(() => setPasteTarget("a"), []);
  const activateSecond = useCallback(() => setPasteTarget("b"), []);
  const enableCompare = useCallback(() => setCompare(true), []);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const showSingle = useCallback(() => setCompare(false), []);
  const togglePortrait = useCallback(() => setPortrait((value) => !value), []);

  const loadInitialFiles = useCallback(
    (files: File[]) => {
      if (!files.length) {
        return;
      }
      first.loadFile(files[0]);
      if (files.length > 1) {
        second.loadFile(files[1]);
        setCompare(true);
      }
      if (files.length > 2) {
        toast.info("一次最多导入两张图片，已读取前两张。");
      }
    },
    [first, second]
  );

  const loadPastedFile =
    compare && pasteTarget === "b" ? second.loadFile : first.loadFile;
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.items ?? [])
        .find((item) => item.kind === "file" && item.type.startsWith("image/"))
        ?.getAsFile();
      if (file) {
        event.preventDefault();
        loadPastedFile(file);
      }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [loadPastedFile]);

  const visibleImages = compare ? [first, second] : [first];
  const ready =
    visibleImages.some((image) => image.result) &&
    visibleImages.every(
      (image) => !image.busy && (!image.source || image.result)
    );
  const exportResult = useCallback(
    async (format: "png" | "json") => {
      const images = compare ? [first, second] : [first];
      const items: ReportItem[] = [];
      for (const [index, image] of images.entries()) {
        if (image.source && image.result) {
          items.push({
            label: index === 0 ? "A" : "B",
            source: image.source,
            region: image.region,
            result: image.result,
          });
        }
      }
      if (!items.length) {
        return;
      }
      setExporting(format);
      try {
        await downloadReport(format, items, settings, portrait);
        toast.success(`${format.toUpperCase()} 报告已生成`);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "报告导出失败，请重试。"
        );
      } finally {
        setExporting(null);
      }
    },
    [compare, first, second, settings, portrait]
  );
  const exportPng = useCallback(() => exportResult("png"), [exportResult]);
  const exportJson = useCallback(() => exportResult("json"), [exportResult]);
  const empty = !(compare || first.source);
  const hasAnalysisImage = Boolean(first.source || second.source);

  return (
    <>
      <SiteHeader wide />
      {empty ? (
        <EmptyState
          firstError={first.error}
          onCompare={enableCompare}
          onFiles={loadInitialFiles}
        />
      ) : (
        <>
          <section
            aria-label="分析工具栏"
            className="bg-background/90 sticky top-14 z-20 border-b backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="hidden text-sm font-semibold tracking-tight sm:inline">
                  色彩分析
                </h1>
                <span
                  aria-hidden
                  className="bg-border hidden h-4 w-px sm:block"
                />
                <fieldset
                  aria-label="分析布局"
                  className="bg-muted flex gap-0.5 rounded-full p-0.5"
                >
                  <Button
                    aria-pressed={!compare}
                    className={
                      compare
                        ? "text-muted-foreground hover:text-foreground"
                        : "bg-background text-foreground ring-foreground/10 hover:bg-background dark:bg-accent dark:hover:bg-accent shadow-xs ring-1"
                    }
                    onClick={showSingle}
                    size="sm"
                    variant="ghost"
                  >
                    单图
                  </Button>
                  <Button
                    aria-pressed={compare}
                    className={
                      compare
                        ? "bg-background text-foreground ring-foreground/10 hover:bg-background dark:bg-accent dark:hover:bg-accent shadow-xs ring-1"
                        : "text-muted-foreground hover:text-foreground"
                    }
                    onClick={enableCompare}
                    size="sm"
                    variant="ghost"
                  >
                    双图
                  </Button>
                </fieldset>
                <Button
                  aria-pressed={portrait}
                  className={cn(portrait && "ring-foreground/15 ring-1")}
                  onClick={togglePortrait}
                  size="sm"
                  variant={portrait ? "secondary" : "ghost"}
                >
                  <UserRoundIcon /> 人像模式
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <SettingsPopover onChange={setSettings} settings={settings} />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        disabled={!ready || Boolean(exporting)}
                        size="sm"
                        variant="outline"
                      />
                    }
                  >
                    {exporting ? (
                      <LoaderCircleIcon className="animate-spin" />
                    ) : (
                      <ArrowDownToLineIcon />
                    )}
                    导出
                    <ChevronDownIcon className="text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onClick={exportPng}>
                      PNG 报告
                      <span className="text-muted-foreground ml-auto text-xs">
                        长图
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={exportJson}>
                      JSON 数据
                      <span className="text-muted-foreground ml-auto text-xs">
                        数值
                      </span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  aria-label="分析方法与快捷键"
                  onClick={openHelp}
                  size="icon-sm"
                  variant="ghost"
                >
                  <CircleHelpIcon />
                </Button>
              </div>
            </div>
          </section>
          <HelpDialog onOpenChange={setHelpOpen} open={helpOpen} />
          {compare ? (
            <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6">
              <section
                aria-label="画布对照"
                className="grid items-stretch gap-4 lg:grid-cols-2"
              >
                <ImageCanvasPanel
                  active={pasteTarget === "a"}
                  compare
                  image={first}
                  label="A"
                  maxHeight={360}
                  onActivate={activateFirst}
                  onScopeChange={setFirstScope}
                  portrait={portrait}
                  scope={firstScope}
                />
                <ImageCanvasPanel
                  active={pasteTarget === "b"}
                  compare
                  image={second}
                  label="B"
                  maxHeight={360}
                  onActivate={activateSecond}
                  onScopeChange={setSecondScope}
                  portrait={portrait}
                  scope={secondScope}
                />
              </section>
              {!!hasAnalysisImage && (
                <>
                  <CompareRow
                    first={
                      <MetricsFor
                        image={first}
                        scope={firstScope}
                        settings={settings}
                      />
                    }
                    second={
                      <MetricsFor
                        image={second}
                        scope={secondScope}
                        settings={settings}
                      />
                    }
                    title="指标对照"
                  />
                  <CompareRow
                    first={
                      <ColorFor
                        compact
                        image={first}
                        scope={firstScope}
                        settings={settings}
                      />
                    }
                    second={
                      <ColorFor
                        compact
                        image={second}
                        scope={secondScope}
                        settings={settings}
                      />
                    }
                    title="色彩对照"
                  />
                  <CompareRow
                    first={
                      <LightnessFor compact image={first} scope={firstScope} />
                    }
                    second={
                      <LightnessFor
                        compact
                        image={second}
                        scope={secondScope}
                      />
                    }
                    title="明暗对照"
                  />
                  <CompareRow
                    first={
                      <NotesFor
                        compact
                        image={first}
                        portrait={portrait}
                        scope={firstScope}
                        settings={settings}
                      />
                    }
                    second={
                      <NotesFor
                        compact
                        image={second}
                        portrait={portrait}
                        scope={secondScope}
                        settings={settings}
                      />
                    }
                    title="解读对照"
                  />
                </>
              )}
            </main>
          ) : (
            <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(360px,44%)_minmax(0,1fr)] xl:grid-cols-[minmax(420px,45%)_minmax(0,1fr)]">
                <div className="lg:sticky lg:top-[7.25rem]">
                  <ImageCanvasPanel
                    active
                    compare={false}
                    image={first}
                    label="A"
                    maxHeight={540}
                    onActivate={activateFirst}
                    onScopeChange={setFirstScope}
                    portrait={portrait}
                    scope={firstScope}
                  />
                </div>
                <div className="min-w-0 space-y-5">
                  <SingleAnalysisColumn
                    image={first}
                    portrait={portrait}
                    scope={firstScope}
                    settings={settings}
                  />
                </div>
              </div>
            </main>
          )}
        </>
      )}
      <SiteFooter />
    </>
  );
}
