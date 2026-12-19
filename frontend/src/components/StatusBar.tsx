import type { Health } from '../api'

type Props = { health: Health | null; failed: boolean }

function Dot({ ok, label, detail }: { ok: boolean | null; label: string; detail?: string }) {
  const state = ok === null ? 'wait' : ok ? 'ok' : 'down'
  const text = ok === null ? '확인 중' : ok ? '연결됨' : '연결 안 됨'
  return (
    <span className={`status status-${state}`} title={detail}>
      <span className="status-dot" aria-hidden="true" />
      {label}
      <span className="sr-only"> {text}</span>
    </span>
  )
}

export default function StatusBar({ health, failed }: Props) {
  const mongo = failed ? false : health ? health.mongo.ok : null
  const es = failed ? false : health ? health.elasticsearch.ok : null
  return (
    <div className="statusbar" aria-label="서버 연결 상태">
      <Dot
        ok={mongo}
        label="MongoDB"
        detail={health?.mongo.ok ? `${health.mongo.database}: 이미지 ${health.mongo.images}, 매핑 ${health.mongo.mappings}` : undefined}
      />
      <Dot
        ok={es}
        label="Elasticsearch"
        detail={health?.elasticsearch.ok ? `${health.elasticsearch.index}: 문서 ${health.elasticsearch.documents}` : undefined}
      />
    </div>
  )
}
