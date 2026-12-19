import { useRef, useState } from 'react'
import { assetUrl } from '../lib/api'
import { cropBetween } from '../lib/crop'
import type { Asset, Crop } from '../lib/types'

export function CropFrame({ asset, crop, onCrop }: { asset: Asset; crop: Crop; onCrop: (crop: Crop) => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ from: [number, number]; to: [number, number] } | null>(null)
  const at = (e: React.PointerEvent): [number, number] => {
    const r = frame.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  const shown = (drag && cropBetween(drag.from, drag.to)) ?? crop
  const percent = (value: number) => `${value * 100}%`
  return (
    <div className="viewer">
      <div ref={frame} className="cropframe" onDragStart={e => e.preventDefault()} style={{ aspectRatio: `${asset.width} / ${asset.height}` }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ from: at(e), to: at(e) }) }}
        onPointerMove={e => drag && setDrag({ ...drag, to: at(e) })}
        onPointerUp={() => { const next = drag && cropBetween(drag.from, drag.to); setDrag(null); if (next) onCrop(next) }}>
        <img src={assetUrl(asset.id)} alt="" draggable={false} />
        <div className="cropbox" style={{ left: percent(shown.x), top: percent(shown.y), width: percent(shown.width), height: percent(shown.height) }} />
      </div>
    </div>
  )
}
