import { createServerFn } from '@tanstack/react-start'
import { setCookie } from '@tanstack/react-start/server'
import { z } from 'zod'
import type { Locale } from './routing'
import { LOCALE_COOKIE, LOCALES } from './routing'

export const rememberLocale = createServerFn({ method: 'POST' })
  .validator((value: Locale) => z.enum(LOCALES).parse(value))
  .handler(({ data }) => {
    setCookie(LOCALE_COOKIE, data, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 31_536_000,
    })
  })
