import { useEffect, useRef, useState } from 'react'
import { api, type ImageDetail } from '../api'
import { koName } from '../data/cocoLabels'

type Props = { id: string; onClose: () => void; onPickLabel: (label: string) => void }

export default function DetailPanel({ id, onClose, onPickLabel }: Props) {
  const [data, setData] = useState<ImageDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let alive = true
    api
      .image(id)
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [id])

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus()
    }
  }, [onClose])

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <h2 id="drawer-title">{data?.file_name ?? '이미지 정보'}</h2>
          <button type="button" className="btn-ghost" onClick={onClose} ref={closeRef}>
            닫기
          </button>
        </div>
        {error && <p className="error">정보를 불러오지 못했습니다 ({error}).</p>}
        {!data && !error && <p className="empty">불러오는 중…</p>}
        {data && (
          <>
            <img className="drawer-img" src={api.imageSrc(data.image_url)} alt={data.labels.map(koName).join(', ')} />
            <h3>라벨</h3>
            <ul className="drawer-labels">
              {data.labels.map((l) => (
                <li key={l}>
                  <button type="button" className="chip" onClick={() => onPickLabel(l)} title={`${l} 로 검색`}>
                    {koName(l)} <span className="chip-count">{l}</span>
                  </button>
                </li>
              ))}
            </ul>
            <h3>MongoDB 문서</h3>
            <dl className="fields">
              <dt>_id</dt>
              <dd>{data.mongo_id}</dd>
              <dt>coco_image_id</dt>
              <dd>{data.coco_image_id}</dd>
              <dt>image_path</dt>
              <dd>{data.image_path}</dd>
              <dt>크기</dt>
              <dd>
                {data.width} × {data.height}
              </dd>
              <dt>source</dt>
              <dd>{data.source}</dd>
            </dl>
            <p className="drawer-note">
              image_data 문서와, image_label 매핑으로 이어진 label 컬렉션을 함께 읽어 보여 줍니다.
            </p>
          </>
        )}
      </aside>
    </div>
  )
}
