import { useCallback, useEffect, useRef, useState } from 'react'
import { api, type Health, type LabelCount, type SearchHit } from './api'
import { koName, resolveLabel } from './data/cocoLabels'
import SearchBar from './components/SearchBar'
import LabelIndex from './components/LabelIndex'
import ResultGrid from './components/ResultGrid'
import DetailPanel from './components/DetailPanel'
import StatusBar from './components/StatusBar'

const PAGE_SIZE = 24

type SearchState = {
  label: string
  total: number
  page: number
  results: SearchHit[]
}

function readQuery(): string {
  return new URLSearchParams(window.location.search).get('q') ?? ''
}

export default function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [healthError, setHealthError] = useState(false)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [search, setSearch] = useState<SearchState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const [scrollTick, setScrollTick] = useState(0)
  // 주소로 바로 들어온 첫 검색은 애니메이션 없이 결과로 이동
  const instantScroll = useRef(false)

  // 새 검색 결과가 화면에 그려진 뒤 결과 위치로 내려간다
  useEffect(() => {
    if (scrollTick === 0) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const instant = reduce || instantScroll.current
    resultsRef.current?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' })
  }, [scrollTick])


  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => setHealthError(true))
    api
      .labels()
      .then((d) => setCounts(Object.fromEntries(d.labels.map((l: LabelCount) => [l.name, l.count]))))
      .catch(() => setHealthError(true))
  }, [])

  const runSearch = useCallback(async (label: string, page = 1) => {
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      const res = await api.search(label, page, PAGE_SIZE)
      setSearch((prev) => ({
        label: res.label,
        total: res.total,
        page: res.page,
        results: page > 1 && prev ? [...prev.results, ...res.results] : res.results,
      }))
      if (page === 1) {
        const url = new URL(window.location.href)
        url.searchParams.set('q', res.label)
        window.history.replaceState(null, '', url)
        setScrollTick((t) => t + 1)
      }
    } catch (e) {
      setError(
        e instanceof TypeError
          ? '검색 서버에 연결하지 못했습니다. backend 가 8000번 포트에서 실행 중인지 확인하세요.'
          : `검색하지 못했습니다 (${(e as Error).message}).`,
      )
    } finally {
      setLoading(false)
    }
  }, [])

  // 주소에 ?q= 가 있으면 바로 검색
  useEffect(() => {
    const q = resolveLabel(readQuery())
    if (q) {
      instantScroll.current = true
      runSearch(q)
    }
  }, [runSearch])

  // 사용자가 직접 고른 검색은 부드럽게 스크롤
  const userSearch = (label: string) => {
    instantScroll.current = false
    runSearch(label)
  }

  const submit = (input: string) => {
    const label = resolveLabel(input)
    if (!label) {
      setNotice(`'${input.trim()}'은(는) COCO 라벨 80개에 없는 이름입니다. 아래 색인에서 골라 보세요.`)
      return
    }
    userSearch(label)
  }

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="/" aria-label="처음 화면으로">
          <span className="brand-mark" aria-hidden="true" />
          COCO 이미지 검색
        </a>
        <StatusBar health={health} failed={healthError} />
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <h1 id="hero-title">사진 속 물체 이름으로 찾기</h1>
          <p className="hero-sub">
            COCO 2017 train {health?.mongo.images?.toLocaleString() ?? '—'}장, 라벨 80개. 영어나 한국어로 입력하세요.
          </p>
          <SearchBar onSubmit={submit} current={search?.label ?? ''} />
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          <LabelIndex counts={counts} active={search?.label ?? null} onPick={userSearch} />
        </section>

        <section className="results" ref={resultsRef} aria-live="polite" aria-busy={loading}>
          {error && <p className="error">{error}</p>}
          {search && (
            <>
              <div className="results-head">
                <h2>
                  {koName(search.label)} <span className="en">{search.label}</span>
                </h2>
                <p>
                  {search.total.toLocaleString()}장 중 {search.results.length.toLocaleString()}장 표시
                </p>
              </div>
              {search.total === 0 ? (
                <p className="empty">이 라벨이 붙은 사진이 없습니다. 다른 라벨을 골라 보세요.</p>
              ) : (
                <ResultGrid hits={search.results} onOpen={setSelected} />
              )}
              {search.results.length < search.total && (
                <div className="more">
                  <button type="button" onClick={() => runSearch(search.label, search.page + 1)} disabled={loading}>
                    {loading ? '불러오는 중…' : `${PAGE_SIZE}장 더 보기`}
                  </button>
                </div>
              )}
            </>
          )}
          {!search && !error && loading && <p className="empty">검색 중…</p>}
        </section>
      </main>

      <footer className="footer">
        분산처리기초 프로젝트. MongoDB 컬렉션 3개에 저장하고 Elasticsearch로 검색합니다. 이미지와 라벨 출처는 COCO 2017입니다.
      </footer>

      {selected && (
        <DetailPanel
          key={selected}
          id={selected}
          onClose={() => setSelected(null)}
          onPickLabel={(l) => {
            setSelected(null)
            userSearch(l)
          }}
        />
      )}
    </div>
  )
}
