// FastAPI 백엔드 호출. 개발 중에는 Vite 프록시가 /api, /images 를 8000번으로 넘긴다.
const BASE = import.meta.env.VITE_API_BASE ?? ''

export type Health = {
  mongo: { ok: boolean; database?: string; images?: number; labels?: number; mappings?: number }
  elasticsearch: { ok: boolean; index?: string; documents?: number }
  image_dir_exists: boolean
}

export type LabelCount = { name: string; count: number }

export type SearchHit = {
  mongo_id: string
  file_name: string
  labels: string[]
  image_url: string
  width: number | null
  height: number | null
}

export type SearchResponse = {
  label: string
  total: number
  page: number
  size: number
  results: SearchHit[]
}

export type ImageDetail = {
  mongo_id: string
  coco_image_id: number
  file_name: string
  image_path: string
  width: number
  height: number
  source: string
  labels: string[]
  image_url: string
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path)
  if (!res.ok) {
    let detail = `${res.status}`
    try {
      const body = await res.json()
      if (body?.detail) detail = typeof body.detail === 'string' ? body.detail : detail
    } catch {
      /* 본문이 JSON 이 아니면 상태 코드만 */
    }
    throw new Error(detail)
  }
  return res.json() as Promise<T>
}

export const api = {
  health: () => get<Health>('/api/health'),
  labels: () => get<{ labels: LabelCount[] }>('/api/labels'),
  search: (label: string, page: number, size = 24) =>
    get<SearchResponse>(`/api/search?label=${encodeURIComponent(label)}&page=${page}&size=${size}`),
  image: (id: string) => get<ImageDetail>(`/api/images/${encodeURIComponent(id)}`),
  imageSrc: (url: string) => BASE + url,
}
