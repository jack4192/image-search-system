import { useId, useState } from 'react'
import { koName, suggest } from '../data/cocoLabels'

type Props = { onSubmit: (input: string) => void; current: string }

export default function SearchBar({ onSubmit, current }: Props) {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()

  // 칩이나 상세 패널에서 검색하면 입력칸도 맞춘다
  const [shown, setShown] = useState(current)
  if (current !== shown) {
    setShown(current)
    if (current) setValue(koName(current))
  }

  const items = open ? suggest(value) : []

  const pick = (name: string) => {
    setValue(koName(name))
    setOpen(false)
    setActive(-1)
    onSubmit(name)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!items.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % items.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      pick(items[active].name)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <form
      className="searchbar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (!value.trim()) return
        setOpen(false)
        onSubmit(value)
      }}
    >
      <div className="search-field">
        <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 20 20" />
        </svg>
        <input
          type="search"
          value={value}
          placeholder="dog, 고양이, traffic light"
          aria-label="라벨 이름"
          role="combobox"
          aria-expanded={items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          onChange={(e) => {
            setValue(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
        />
        {items.length > 0 && (
          <ul className="suggest" id={listId} role="listbox">
            {items.map((l, i) => (
              <li
                key={l.name}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'is-active' : undefined}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(l.name)
                }}
              >
                <span>{l.ko}</span>
                <span className="en">{l.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="btn-primary">
        검색
      </button>
    </form>
  )
}
