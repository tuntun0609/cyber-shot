'use client'

import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useCallback, useEffect, useState } from 'react'
import { PreferenceSelect } from '@/components/site/preference-select'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import * as m from '@/paraglide/messages'

const THEMES = [
  {
    icon: SunIcon,
    get label() {
      return m.theme_toggle_light()
    },
    value: 'light',
  },
  {
    icon: MoonIcon,
    get label() {
      return m.theme_toggle_dark()
    },
    value: 'dark',
  },
  {
    icon: MonitorIcon,
    get label() {
      return m.theme_toggle_system()
    },
    value: 'system',
  },
] as const

export function ThemeToggle({ mobile = false }: { mobile?: boolean }) {
  const { setTheme, theme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  // 水合前读不到 theme，先用占位图标避免不一致
  const CurrentIcon = mounted
    ? (THEMES.find((item) => item.value === theme)?.icon ?? MonitorIcon)
    : MonitorIcon
  const handleChange = useCallback(
    (value: unknown) => {
      if (typeof value === 'string') {
        setTheme(value)
      }
    },
    [setTheme]
  )

  if (mobile) {
    return (
      <PreferenceSelect
        icon={CurrentIcon}
        label={m.theme_toggle_theme()}
        onValueChange={setTheme}
        value={mounted ? (theme ?? 'system') : 'system'}
      >
        {THEMES.map(({ label, value }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </PreferenceSelect>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={m.theme_toggle_change_theme()}
            size='icon-lg'
            variant='ghost'
          />
        }
      >
        <CurrentIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-36'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.theme_toggle_theme()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup onValueChange={handleChange} value={theme}>
            {THEMES.map(({ icon: Icon, label, value }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
