import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'
import type { InfoRef } from '../lib/info'
import { msg } from '../lib/msg'

/** An (i)-popover blurb resolved in the current UI language. */
export interface InfoContent {
  /** Plain text — popover heading and aria-label. */
  title: string
  /** Glossary-HTML (`{{gl:term}}` placeholders are expanded by `Popover`). */
  body: string
  link: string | undefined
  linkText: string | undefined
}

/** Popover-ready text for an `InfoRef`, resolved in the current UI language. */
export function useInfoContent({ key, params, link }: InfoRef): InfoContent {
  const { t, i18n } = useTranslation()
  const linkTextKey = `${key}.linkText`
  return {
    title: tMsg(t, msg(`${key}.title`, params)),
    body: tMsg(t, msg(`${key}.body`, params)),
    link,
    linkText: i18n.exists(linkTextKey) ? tMsg(t, msg(linkTextKey)) : undefined,
  }
}
