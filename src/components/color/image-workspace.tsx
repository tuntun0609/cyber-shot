import { ClipboardIcon, ImagePlusIcon, XIcon } from "lucide-react";
import type { ChangeEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { percent } from "@/lib/color/presentation";
import type { Region } from "@/lib/color/types";
import { cn } from "@/lib/utils";
import { ImageSelection } from "./image-selection";
import type { ColorImageState } from "./use-color-image";

export type AnalysisScope = "full" | "region";
export type CanvasViewMode = "original" | "gray";

function SmallSegmentButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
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

export function ImageCanvasPanel({
  image,
  label,
  compare,
  active,
  onActivate,
  portrait,
  scope,
  onScopeChange,
  maxHeight = 540,
}: {
  image: ColorImageState;
  label: "A" | "B";
  compare: boolean;
  active: boolean;
  onActivate: () => void;
  portrait: boolean;
  scope: AnalysisScope;
  onScopeChange: (scope: AnalysisScope) => void;
  maxHeight?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLElement>(null);
  const [dragging, setDragging] = useState(false);
  const [viewMode, setViewMode] = useState<CanvasViewMode>("original");
  const { source, region, error } = image;
  const chooseFile = useCallback(() => inputRef.current?.click(), []);
  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.item(0);
      if (file) {
        onActivate();
        image.loadFile(file);
      }
      event.target.value = "";
    },
    [image, onActivate]
  );
  const selectRegion = useCallback(
    (next: Region | null) => {
      image.setRegion(next);
      onScopeChange(next ? "region" : "full");
    },
    [image, onScopeChange]
  );
  const clearRegion = useCallback(() => selectRegion(null), [selectRegion]);
  const clearImage = useCallback(() => {
    onScopeChange("full");
    image.clear();
  }, [image, onScopeChange]);
  const activeScope = scope === "region" && region ? "region" : "full";
  const showFull = useCallback(() => onScopeChange("full"), [onScopeChange]);
  const showRegion = useCallback(
    () => onScopeChange("region"),
    [onScopeChange]
  );
  const showOriginal = useCallback(() => setViewMode("original"), []);
  const showGray = useCallback(() => setViewMode("gray"), []);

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
      onActivate();
      const file = event.dataTransfer?.files.item(0);
      if (file) {
        image.loadFile(file);
      }
      if ((event.dataTransfer?.files.length ?? 0) > 1) {
        toast.info("每个位置仅接收一张图片，已读取第一张。");
      }
    };
    element.addEventListener("dragover", over);
    element.addEventListener("dragleave", leave);
    element.addEventListener("drop", drop);
    return () => {
      element.removeEventListener("dragover", over);
      element.removeEventListener("dragleave", leave);
      element.removeEventListener("drop", drop);
    };
  }, [image, onActivate]);

  return (
    <section
      aria-label={`图片 ${label}`}
      className={cn(
        "bg-card ring-foreground/8 flex h-full min-w-0 flex-col overflow-hidden rounded-2xl ring-1 transition-shadow",
        dragging && "ring-foreground/40 ring-2"
      )}
      ref={dropRef}
    >
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {!!compare && (
            <span className="bg-primary text-primary-foreground grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium">
              {label}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-medium" title={source?.name}>
              {source?.name ?? `导入图片 ${label}`}
            </h2>
            <p className="text-muted-foreground text-xs tabular-nums">
              {source
                ? `${source.originalWidth} × ${source.originalHeight} · 分析 ${source.width} × ${source.height}`
                : "JPG / PNG / WebP · 最大 20 MB"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!!compare && (
            <Button
              aria-pressed={active}
              onClick={onActivate}
              size="xs"
              variant={active ? "secondary" : "ghost"}
            >
              <ClipboardIcon /> {active ? "粘贴目标" : "设为粘贴目标"}
            </Button>
          )}
          {!!source && (
            <>
              <Button onClick={chooseFile} size="sm" variant="outline">
                替换
              </Button>
              <Button
                aria-label={`移除图片 ${label}`}
                onClick={clearImage}
                size="icon-sm"
                variant="ghost"
              >
                <XIcon />
              </Button>
            </>
          )}
        </div>
      </div>
      <input
        accept="image/jpeg,image/png,image/webp"
        aria-label={`选择图片 ${label}`}
        className="sr-only"
        onChange={handleFileChange}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      {!!error && (
        <p className="text-destructive border-b px-4 py-2 text-sm" role="alert">
          {error}
        </p>
      )}
      <div className="min-w-0 flex-1 p-3">
        {source ? (
          <ImageSelection
            maxHeight={maxHeight}
            onSelect={selectRegion}
            region={region}
            source={source}
            viewMode={viewMode}
          />
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center">
            <span className="bg-muted text-muted-foreground grid size-10 place-items-center rounded-xl">
              <ImagePlusIcon className="size-5" />
            </span>
            <p className="text-sm">拖入图片，或从剪贴板粘贴</p>
            <Button onClick={chooseFile} size="sm" variant="outline">
              <ImagePlusIcon /> 选择图片 {label}
            </Button>
            <p className="text-muted-foreground text-xs">图片仅在本机处理</p>
          </div>
        )}
      </div>
      {!!source && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="bg-muted flex gap-0.5 rounded-full p-0.5">
              <SmallSegmentButton
                active={activeScope === "full"}
                onClick={showFull}
              >
                全图
              </SmallSegmentButton>
              <SmallSegmentButton
                active={activeScope === "region"}
                disabled={!region}
                onClick={showRegion}
              >
                选区
              </SmallSegmentButton>
            </div>
            {region ? (
              <>
                <Button
                  aria-label="清除选区"
                  onClick={clearRegion}
                  size="icon-xs"
                  variant="ghost"
                >
                  <XIcon />
                </Button>
                <p className="text-muted-foreground text-xs tabular-nums">
                  x {percent(region.x * 100)} · y {percent(region.y * 100)} ·{" "}
                  {percent(region.width * 100)} × {percent(region.height * 100)}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground/75 text-xs">
                {portrait ? "拖动框选皮肤、服装或背景" : "拖动图片框选局部"}
              </p>
            )}
          </div>
          <div className="bg-muted flex gap-0.5 rounded-full p-0.5">
            <SmallSegmentButton
              active={viewMode === "original"}
              onClick={showOriginal}
            >
              原图
            </SmallSegmentButton>
            <SmallSegmentButton active={viewMode === "gray"} onClick={showGray}>
              感知黑白
            </SmallSegmentButton>
          </div>
        </div>
      )}
    </section>
  );
}
