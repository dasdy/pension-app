import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import type { TornadoRow } from '../../lib/tornado'
import type { TornadoMode } from '../../lib/types'

/** Screen-reader table of the tornado deltas, shared by the desktop and mobile tornado. */
export function TornadoSrTable({
  rows,
  mode,
  format,
}: {
  rows: TornadoRow[]
  mode: TornadoMode
  format: (v: number) => string
}) {
  const { t } = useTranslation(['common', 'charts'])
  return (
    <figcaption className="sr-only">
      <table>
        <caption>
          {mode === 'pension'
            ? t('charts:tornado.captionPension')
            : t('charts:tornado.captionPortfolio')}
        </caption>
        <thead>
          <tr>
            <th scope="col">{t('charts:tornado.input')}</th>
            <th scope="col">{t('charts:tornado.lowSide')}</th>
            <th scope="col">{t('charts:tornado.highSide')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-tornado-row={r.id}>
              <th scope="row">{tMsg(t, r.label)}</th>
              <td>{format(r.dLo)}</td>
              <td>{format(r.dHi)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figcaption>
  )
}
