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
      <MobileSectionNav scrollRef={canvasRef} />
      <MobileCanvas scrollRef={canvasRef} />
      <div className="m-scrim" onClick={collapseSheet} aria-hidden={detent === 'peek'} />
      <MobileBottomSheet detent={detent} onCycle={() => setDetent(nextDetent(detent))} />

      {menuOpen && (
        <MobileMenuSheet
          onClose={() => setMenuOpen(false)}
          onOpenAssumptions={() => setSubView('assumptions')}
          onOpenFaq={() => setSubView('faq')}
        />
      )}

      {subView !== null && <MobileSubView kind={subView} onClose={() => setSubView(null)} />}
    </div>
  )
}
