import { useRef, useState } from 'react'
import { MobileAppBar } from '../components/mobile/MobileAppBar'
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet'
import { nextDetent, type Detent } from '../components/mobile/sheetDetent'
import { MobileCanvas } from '../components/mobile/MobileCanvas'
import { MobileSectionNav } from '../components/mobile/MobileSectionNav'
import { MobileMenuSheet } from '../components/mobile/MobileMenuSheet'
import { MobileSubView, type MobileSubViewKind } from '../components/mobile/MobileSubView'

export function MobileLiveSheetView() {
  const [detent, setDetent] = useState<Detent>('peek')
  const [menuOpen, setMenuOpen] = useState(false)
  const [subView, setSubView] = useState<MobileSubViewKind | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  const collapseSheet = () => setDetent('peek')

  return (
    <div className="m-shell" data-detent={detent}>
      <MobileAppBar onOpenMenu={() => setMenuOpen(true)} />
      <main id="main-content" tabIndex={-1} className="m-main">
        {subView !== null ? (
          <MobileSubView kind={subView} onClose={() => setSubView(null)} />
        ) : (
          <>
            <MobileSectionNav scrollRef={canvasRef} />
            <MobileCanvas scrollRef={canvasRef} />
          </>
        )}
      </main>
      {subView === null && (
        <>
          <button
            type="button"
            className="m-scrim"
            onClick={collapseSheet}
            aria-label="Collapse details sheet"
            tabIndex={detent === 'peek' ? -1 : 0}
            aria-hidden={detent === 'peek'}
          />
          <MobileBottomSheet detent={detent} onCycle={() => setDetent(nextDetent(detent))} />
        </>
      )}

      {menuOpen && (
        <MobileMenuSheet
          onClose={() => setMenuOpen(false)}
          onOpenAssumptions={() => setSubView('assumptions')}
          onOpenFaq={() => setSubView('faq')}
        />
      )}
    </div>
  )
}
