import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'
import type { InfoContent, InfoRef } from '../lib/info'
import { msg } from '../lib/msg'

/** Popover-ready text for an `InfoRef`, resolved in the current UI language. */
export function useInfoContent(info: InfoRef | InfoContent): InfoContent {
  const { t, i18n } = useTranslation()
  if (!('key' in info)) return info
  const { key, params, link } = info
  const linkTextKey = `${key}.linkText`
  return {
    title: tMsg(t, msg(`${key}.title`, params)),
    body: tMsg(t, msg(`${key}.body`, params)),
    link,
    linkText: i18n.exists(linkTextKey) ? tMsg(t, msg(linkTextKey)) : undefined,
  }
}
