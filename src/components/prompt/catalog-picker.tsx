import type { ChangeEvent } from "react";
import { useCallback, useMemo, useState } from "react";
import { ItemImage } from "@/components/catalog/item-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { GenderFilter } from "@/lib/catalog/search";
import { isGenderFilter, matchesQueryWords } from "@/lib/catalog/search";
import type { Category, ItemView } from "@/lib/catalog/view";
import { CATEGORY_LABELS } from "@/lib/catalog/view";
import { cn } from "@/lib/utils";

const GENDER_OPTIONS: { label: string; value: GenderFilter }[] = [
  { label: "全部", value: "all" },
  { label: "女", value: "female" },
  { label: "男", value: "male" },
];

function PickerItem({
  item,
  onSelect,
  selected,
}: {
  item: ItemView;
  onSelect: (item: ItemView) => void;
  selected: boolean;
}) {
  const handleClick = useCallback(() => onSelect(item), [item, onSelect]);
  return (
    <li>
      <button
        aria-pressed={selected}
        className={cn(
          "can-hover:hover:ring-foreground/30 ring-foreground/10 grid w-full gap-1.5 rounded-xl p-1.5 text-left ring-1 transition",
          selected && "ring-primary ring-2"
        )}
        onClick={handleClick}
        type="button"
      >
        <span className="bg-muted relative block aspect-3/4 overflow-hidden rounded-lg">
          <ItemImage
            alt=""
            aspectRatio={item.thumbAspectRatio ?? 3 / 4}
            className={item.category === "pose" ? "bg-white" : undefined}
            fit={item.category === "pose" ? "contain" : "cover"}
            sizes="(min-width: 640px) 140px, 30vw"
            src={item.thumbSrc}
          />
        </span>
        <span className="line-clamp-2 px-0.5 text-xs">{item.name}</span>
      </button>
    </li>
  );
}

export function CatalogPicker({
  category,
  defaultGender,
  items,
  onClose,
  onSelect,
  selectedId,
}: {
  category: Category;
  defaultGender: GenderFilter;
  items: ItemView[];
  onClose: () => void;
  onSelect: (item: ItemView) => void;
  selectedId?: number;
}) {
  const [query, setQuery] = useState("");
  const [gender, setGender] = useState<GenderFilter>(defaultGender);
  const label = CATEGORY_LABELS[category];

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (gender === "all" ||
            item.gender === gender ||
            item.gender === "any") &&
          matchesQueryWords(query, [item.name, ...item.tags])
      ),
    [gender, items, query]
  );

  const handleQuery = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setQuery(event.currentTarget.value),
    []
  );
  const handleGender = useCallback((value: string[]) => {
    const [next] = value;
    setGender(isGenderFilter(next) ? next : "all");
  }, []);
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose]
  );

  return (
    <Dialog onOpenChange={handleOpenChange} open>
      <DialogContent className="flex max-h-[85svh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>从{label}库选择</DialogTitle>
          <DialogDescription>
            选中后会把该素材的提示词带入「{label}」一块。
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label={`搜索${label}`}
            className="max-w-xs"
            onChange={handleQuery}
            placeholder="按名称或标签搜索"
            type="search"
            value={query}
          />
          <ToggleGroup
            aria-label="性别"
            onValueChange={handleGender}
            size="sm"
            spacing={1}
            value={[gender]}
            variant="outline"
          >
            {GENDER_OPTIONS.map((option) => (
              <ToggleGroupItem
                className="aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary"
                key={option.value}
                value={option.value}
              >
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-1">
          {visible.length > 0 ? (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {visible.map((item) => (
                <PickerItem
                  item={item}
                  key={item.id}
                  onSelect={onSelect}
                  selected={item.id === selectedId}
                />
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground py-10 text-center">
              没有符合条件的{label}。
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
