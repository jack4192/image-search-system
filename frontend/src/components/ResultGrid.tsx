import { useState } from 'react'
import { api, type SearchHit } from '../api'
import { koName } from '../data/cocoLabels'

type Props = { hits: SearchHit[]; onOpen: (id: string) => void }

const ROW_HEIGHT = 190

function Tile({ hit, onOpen }: { hit: SearchHit; onOpen: (id: string) => void }) {
  const [broken, setBroken] = useState(false)
  const ratio = hit.width && hit.height ? hit.width / hit.height : 4 / 3
  return (
    <li className="tile" style={{ flexGrow: ratio, flexBasis: `${ratio * ROW_HEIGHT}px` }}>
      <button type="button" onClick={() => onOpen(hit.mongo_id)} aria-label={`${hit.file_name} 자세히 보기`}>
        <span className="tile-frame" style={{ aspectRatio: `${ratio}` }}>
          {broken ? (
            <span className="tile-missing">이미지 파일 없음</span>
          ) : (
            <img src={api.imageSrc(hit.image_url)} alt={hit.labels.map(koName).join(', ')} loading="lazy" onError={() => setBroken(true)} />
          )}
        </span>
        <span className="tile-labels">{hit.labels.map(koName).join(' · ')}</span>
      </button>
    </li>
  )
}

export default function ResultGrid({ hits, onOpen }: Props) {
  return (
    <ul className="grid">
      {hits.map((h) => (
        <Tile key={h.mongo_id} hit={h} onOpen={onOpen} />
      ))}
      <li className="grid-filler" aria-hidden="true" />
    </ul>
  )
}
