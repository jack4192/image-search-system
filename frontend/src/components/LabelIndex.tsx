import { GROUPS, LABELS } from '../data/cocoLabels'

type Props = {
  counts: Record<string, number>
  active: string | null
  onPick: (label: string) => void
}

export default function LabelIndex({ counts, active, onPick }: Props) {
  const loaded = Object.keys(counts).length > 0
  return (
    <nav className="label-index" aria-label="라벨 색인">
      {GROUPS.map((g) => {
        const labels = LABELS.filter((l) => l.group === g.id)
        return (
          <div className="group" key={g.id}>
            <h3>{g.name}</h3>
            <ul>
              {labels.map((l) => {
                const n = counts[l.name]
                const empty = loaded && !n
                return (
                  <li key={l.name}>
                    <button
                      type="button"
                      className={`chip${active === l.name ? ' is-active' : ''}${empty ? ' is-empty' : ''}`}
                      onClick={() => onPick(l.name)}
                      aria-pressed={active === l.name}
                      title={l.name}
                    >
                      {l.ko}
                      <span className="chip-count">{loaded ? (n ?? 0).toLocaleString() : ''}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}
