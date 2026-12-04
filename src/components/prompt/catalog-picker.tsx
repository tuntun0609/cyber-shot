import { useCallback, useMemo, useState } from 'react'
import { ItemImage } from '@/components/catalog/item-image'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SearchInput } from '@/components/ui/search-input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { GenderFilter } from '@/lib/catalog/search'
import { isGenderFilter, matchesQueryWords } from '@/lib/catalog/search'
import { itemName, searchAliases } from '@/lib/catalog/translations'
import type { Category, ItemView } from '@/lib/catalog/view'
import { CATEGORY_LABELS } from '@/lib/catalog/view'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

const GENDER_OPTIONS: { label: string; value: GenderFilter }[] = [
  {
    get label() {
      return m.catalog_browser_all()
    },
    value: 'all',
  },
  {
    get label() {
      return m.catalog_browser_women()
    },
    value: 'female',
  },
  {
    get label() {
      return m.catalog_browser_men()
    },
    value: 'male',
  },
]

function PickerItem({
  item,
  onSelect,
  selected,
}: {
  item: ItemView
  onSelect: (item: ItemView) => void
  selected: boolean
}) {
  const handleClick = useCallback(() => onSelect(item), [item, onSelect])
  return (
    <li>
      <button
        aria-pressed={selected}
        className={cn(
          'can-hover:hover:ring-foreground/30 ring-foreground/10 grid w-full gap-1.5 rounded-xl p-1.5 text-left ring-1 transition',
          selected && 'ring-primary ring-2'
        )}
        onClick={handleClick}
        type='button'
      >
        <span className='bg-muted relative block aspect-3/4 overflow-hidden rounded-lg'>
          <ItemImage
            alt=''
            aspectRatio={item.thumbAspectRatio ?? 3 / 4}
            className={item.category === 'pose' ? 'bg-white' : undefined}
            fit={item.category === 'pose' ? 'contain' : 'cover'}
            sizes='(min-width: 640px) 140px, 30vw'
            src={item.thumbSrc}
          />
        </span>
        <span className='line-clamp-2 px-0.5 text-xs'>{itemName(item)}</span>
      </button>
    </li>
  )
}

export function CatalogPicker({
  category,
  defaultGender,
  items,
  onClose,
  onSelect,
  selectedId,
}: {
  category: Category
  defaultGender: GenderFilter
  items: ItemView[]
  onClose: () => void
  onSelect: (item: ItemView) => void
  selectedId?: number
}) {
  const [query, setQuery] = useState('')
  const [gender, setGender] = useState<GenderFilter>(defaultGender)
  const label = CATEGORY_LABELS[category]

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (gender === 'all' ||
            item.gender === gender ||
            item.gender === 'any') &&
          matchesQueryWords(query, [...searchAliases(item), ...item.tags])
      ),
    [gender, items, query]
  )

  const handleGender = useCallback((value: string[]) => {
    const [next] = value
    setGender(isGenderFilter(next) ? next : 'all')
  }, [])
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose()
      }
    },
    [onClose]
  )

  return (
    <Dialog onOpenChange={handleOpenChange} open>
      <DialogContent className='flex max-h-[85svh] flex-col sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>
            {m.catalog_picker_choose_from_the()}
            {label}
            {m.catalog_picker_library()}
          </DialogTitle>
          <DialogDescription>
            {m.catalog_picker_the_selected_prompt_is_inserted_into_the()}
            {label}
            {m.catalog_picker_section()}
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-wrap items-center gap-2'>
          <SearchInput
            aria-label={m.catalog_picker_search({ v0: String(label) })}
            className='max-w-xs'
            onSearch={setQuery}
            placeholder={m.catalog_picker_search_by_name_or_tag()}
            value={query}
          />
          <ToggleGroup
            aria-label={m.catalog_browser_gender_51()}
            onValueChange={handleGender}
            size='sm'
            spacing={1}
            value={[gender]}
            variant='outline'
          >
            {GENDER_OPTIONS.map((option) => (
              <ToggleGroupItem
                className='aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary'
                key={option.value}
                value={option.value}
              >
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className='-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-1'>
          {visible.length > 0 ? (
            <ul className='grid grid-cols-3 gap-3 sm:grid-cols-5'>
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
            <p className='text-muted-foreground py-10 text-center'>
              {m.catalog_picker_no_matches()}
              {label}。
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
