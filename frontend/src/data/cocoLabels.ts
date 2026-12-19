// COCO 2017 라벨 80개의 상위 분류(supercategory)와 화면에 보여 줄 한국어 이름.
// DB와 Elasticsearch에는 영어 라벨만 있고, 한국어는 화면에서만 쓴다.

export type Group = { id: string; name: string }

export const GROUPS: Group[] = [
  { id: 'person', name: '사람' },
  { id: 'vehicle', name: '탈것' },
  { id: 'outdoor', name: '거리' },
  { id: 'animal', name: '동물' },
  { id: 'accessory', name: '소지품' },
  { id: 'sports', name: '스포츠' },
  { id: 'kitchen', name: '주방용품' },
  { id: 'food', name: '음식' },
  { id: 'furniture', name: '가구' },
  { id: 'electronic', name: '전자기기' },
  { id: 'appliance', name: '가전' },
  { id: 'indoor', name: '실내 물건' },
]

// [영어 라벨, 상위 분류, 한국어 이름]
const RAW: [string, string, string][] = [
  ['person', 'person', '사람'],
  ['bicycle', 'vehicle', '자전거'],
  ['car', 'vehicle', '자동차'],
  ['motorcycle', 'vehicle', '오토바이'],
  ['airplane', 'vehicle', '비행기'],
  ['bus', 'vehicle', '버스'],
  ['train', 'vehicle', '기차'],
  ['truck', 'vehicle', '트럭'],
  ['boat', 'vehicle', '배'],
  ['traffic light', 'outdoor', '신호등'],
  ['fire hydrant', 'outdoor', '소화전'],
  ['stop sign', 'outdoor', '정지 표지판'],
  ['parking meter', 'outdoor', '주차 요금기'],
  ['bench', 'outdoor', '벤치'],
  ['bird', 'animal', '새'],
  ['cat', 'animal', '고양이'],
  ['dog', 'animal', '개'],
  ['horse', 'animal', '말'],
  ['sheep', 'animal', '양'],
  ['cow', 'animal', '소'],
  ['elephant', 'animal', '코끼리'],
  ['bear', 'animal', '곰'],
  ['zebra', 'animal', '얼룩말'],
  ['giraffe', 'animal', '기린'],
  ['backpack', 'accessory', '배낭'],
  ['umbrella', 'accessory', '우산'],
  ['handbag', 'accessory', '핸드백'],
  ['tie', 'accessory', '넥타이'],
  ['suitcase', 'accessory', '여행 가방'],
  ['frisbee', 'sports', '프리스비'],
  ['skis', 'sports', '스키'],
  ['snowboard', 'sports', '스노보드'],
  ['sports ball', 'sports', '공'],
  ['kite', 'sports', '연'],
  ['baseball bat', 'sports', '야구 방망이'],
  ['baseball glove', 'sports', '야구 글러브'],
  ['skateboard', 'sports', '스케이트보드'],
  ['surfboard', 'sports', '서핑보드'],
  ['tennis racket', 'sports', '테니스 라켓'],
  ['bottle', 'kitchen', '병'],
  ['wine glass', 'kitchen', '와인잔'],
  ['cup', 'kitchen', '컵'],
  ['fork', 'kitchen', '포크'],
  ['knife', 'kitchen', '칼'],
  ['spoon', 'kitchen', '숟가락'],
  ['bowl', 'kitchen', '그릇'],
  ['banana', 'food', '바나나'],
  ['apple', 'food', '사과'],
  ['sandwich', 'food', '샌드위치'],
  ['orange', 'food', '오렌지'],
  ['broccoli', 'food', '브로콜리'],
  ['carrot', 'food', '당근'],
  ['hot dog', 'food', '핫도그'],
  ['pizza', 'food', '피자'],
  ['donut', 'food', '도넛'],
  ['cake', 'food', '케이크'],
  ['chair', 'furniture', '의자'],
  ['couch', 'furniture', '소파'],
  ['potted plant', 'furniture', '화분'],
  ['bed', 'furniture', '침대'],
  ['dining table', 'furniture', '식탁'],
  ['toilet', 'furniture', '변기'],
  ['tv', 'electronic', 'TV'],
  ['laptop', 'electronic', '노트북'],
  ['mouse', 'electronic', '마우스'],
  ['remote', 'electronic', '리모컨'],
  ['keyboard', 'electronic', '키보드'],
  ['cell phone', 'electronic', '휴대폰'],
  ['microwave', 'appliance', '전자레인지'],
  ['oven', 'appliance', '오븐'],
  ['toaster', 'appliance', '토스터'],
  ['sink', 'appliance', '싱크대'],
  ['refrigerator', 'appliance', '냉장고'],
  ['book', 'indoor', '책'],
  ['clock', 'indoor', '시계'],
  ['vase', 'indoor', '꽃병'],
  ['scissors', 'indoor', '가위'],
  ['teddy bear', 'indoor', '곰인형'],
  ['hair drier', 'indoor', '헤어드라이어'],
  ['toothbrush', 'indoor', '칫솔'],
]

export type LabelInfo = { name: string; group: string; ko: string }

export const LABELS: LabelInfo[] = RAW.map(([name, group, ko]) => ({ name, group, ko }))

const BY_NAME = new Map(LABELS.map((l) => [l.name, l]))

// 한국어로 부르는 다른 이름도 받아 준다
const KO_ALIASES: Record<string, string> = {
  강아지: 'dog',
  사람들: 'person',
  차: 'car',
  휴대전화: 'cell phone',
  핸드폰: 'cell phone',
  텔레비전: 'tv',
  티비: 'tv',
  가방: 'handbag',
  테디베어: 'teddy bear',
  드라이어: 'hair drier',
  공원벤치: 'bench',
}

export function koName(name: string): string {
  return BY_NAME.get(name)?.ko ?? name
}

/** 입력한 글자(영어 또는 한국어)를 영어 라벨로 바꾼다. 없으면 null. */
export function resolveLabel(input: string): string | null {
  const q = input.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!q) return null
  if (BY_NAME.has(q)) return q
  const compact = q.replace(/\s/g, '')
  const ko = LABELS.find((l) => l.ko.replace(/\s/g, '') === compact)
  if (ko) return ko.name
  return KO_ALIASES[compact] ?? null
}

/** 자동완성 후보: 영어·한국어 앞부분 또는 포함 */
export function suggest(input: string, limit = 8): LabelInfo[] {
  const q = input.trim().toLowerCase()
  if (!q) return []
  const starts: LabelInfo[] = []
  const contains: LabelInfo[] = []
  for (const l of LABELS) {
    const en = l.name
    const ko = l.ko.toLowerCase()
    if (en.startsWith(q) || ko.startsWith(q)) starts.push(l)
    else if (en.includes(q) || ko.includes(q)) contains.push(l)
  }
  return [...starts, ...contains].slice(0, limit)
}
