import { useRouter } from '@tanstack/react-router'
import { LanguagesIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useCallback } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { rememberLocale } from '@/lib/i18n/preferences.functions'
import type { Locale } from '@/lib/i18n/routing'
import { LANGUAGE_NAME, LOCALES, localizedPath } from '@/lib/i18n/routing'
import { LOCALE_EVENT, useLocale } from '@/lib/i18n/use-locale'
import * as m from '@/paraglide/messages'

export function LanguagePicker() {
  const router = useRouter()
  const current = useLocale()
  const select = useCallback(
    async (event: MouseEvent<HTMLElement>) => {
      const locale = event.currentTarget.lang as Locale
      const url = new URL(window.location.href)
      url.pathname = localizedPath(url.pathname, locale)
      // A failed preference write must not prevent switching the current page.
      const saved = rememberLocale({ data: locale }).catch(() => undefined)
      if (current === locale) {
        return
      }
      router.history.replace(
        `${url.pathname}${url.search}${url.hash}`,
        router.history.location.state
      )
      router.history.flush()
      window.dispatchEvent(new Event(LOCALE_EVENT))
      await Promise.all([router.invalidate(), saved])
    },
    [current, router]
  )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={m.language()}
            size='icon'
            title={m.language()}
            variant='ghost'
          />
        }
      >
        <LanguagesIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        {LOCALES.map((locale) => (
          <DropdownMenuItem key={locale} lang={locale} onClick={select}>
            {LANGUAGE_NAME[locale]}
            {locale === current ? ' ✓' : ''}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
