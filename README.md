# COCO 이미지 검색 시스템

COCO 2017 train 이미지 10,000장의 라벨을 MongoDB에 저장하고, Elasticsearch로 색인해서 물체 이름으로 사진을 찾는 시스템입니다.
인하대학교 분산처리기초(2026-1학기) 과제로 주피터 노트북 하나에 만들었던 것을 FastAPI 백엔드와 React 프론트엔드로 나눠 다시 구성했습니다.

![검색 결과 화면](docs/screenshots/02-results.jpg)

## 기존 프로젝트를 보완한 버전입니다

원래 프로젝트는 주피터 노트북(`prac.ipynb`) 하나에 적재, 색인, 검색, 결과 표시가 모두 들어 있었고, 결과는 matplotlib 그림으로만 볼 수 있었습니다. 원래 코드는 [`demo/`](demo/)에 담아 두었습니다.

원래 것을 그대로 쓴 부분

- MongoDB 구조: `image_db`의 `image_data`, `label`, `image_label` 컬렉션 3개와 각 문서의 필드
- 적재 로직: COCO annotation에서 앞 N장 선택, 라벨 80개를 먼저 저장, 이미지와 매핑의 중복 삽입 방지
- 색인 로직: 이미지별 라벨을 모아 `{mongo_id, file_name, image_path, labels}` 문서로 저장
- Elasticsearch 인덱스 이름(`image_search_index`)과 매핑

보완한 부분

- 화면 분리: matplotlib 그림 대신 React 웹 화면 (라벨 색인, 한국어 입력, 자동완성, 더 보기, 상세 패널)
- API화: 노트북 셀로 하던 검색을 FastAPI API로 바꿈
- 디자인: 흰색 바탕에 하늘색·남색 포인트
- 셀에 적혀 있던 Elasticsearch 비밀번호를 `backend/.env`로 뺌
- 노트북 셀을 실행 인자가 있는 스크립트로 옮기고, 색인 문서 id를 `mongo_id`로 지정해 다시 실행해도 겹치지 않게 함
- 검색 쿼리: 원래 `{"match": {"labels": "dog"}}`는 `labels`가 text 필드라 단어 단위로 비교해서, `dog`를 찾으면 `hot dog` 사진도 함께 나왔습니다. 지금은 `match_phrase`로 후보를 좁힌 뒤, 검색할 때만 쓰는 runtime 필드로 라벨 값이 정확히 같은 문서만 남깁니다. 바꾼 뒤 라벨 80개 모두 검색 결과 수가 MongoDB의 라벨별 사진 수와 같은 것을 확인했습니다.
- 저장소를 받아 바로 돌려 볼 수 있도록 샘플 200장과 COCO 내려받기 스크립트를 추가

## 구조

```mermaid
flowchart LR
    A["COCO annotation JSON<br/>instances_train2017.json"] -->|load_coco_to_mongo.py| B[("MongoDB image_db<br/>image_data / label / image_label")]
    B -->|index_to_elasticsearch.py| C[("Elasticsearch<br/>image_search_index")]
    U["React 화면<br/>localhost:5173"] -->|/api, /images| F["FastAPI<br/>localhost:8000"]
    F -->|라벨 검색| C
    F -->|이미지 크기·라벨 조회| B
    F -->|이미지 파일| D["IMAGE_DIR<br/>COCO jpg"]
```

- **적재**: COCO annotation에서 앞 10,000장을 골라 MongoDB 컬렉션 3개에 나눠 넣습니다.
  - `image_data`: 이미지 한 장당 문서 하나 (`coco_image_id`, `file_name`, `image_path`, `width`, `height`, `source`)
  - `label`: 라벨 80개 (`label_name`)
  - `image_label`: 이미지와 라벨을 잇는 매핑 (`image_id`, `label_id`)
- **색인**: MongoDB에서 이미지별 라벨을 모아 Elasticsearch 문서 `{mongo_id, file_name, image_path, labels}`로 넣습니다.
- **검색**: 백엔드가 Elasticsearch에서 라벨로 찾고, 찾은 문서의 `mongo_id`로 MongoDB에서 가로·세로 크기를 가져와 화면에 넘깁니다. 사진을 누르면 MongoDB의 세 컬렉션을 이어서 읽은 정보를 보여 줍니다.

## 기능

- 라벨 이름으로 검색 (영어 또는 한국어. `강아지`를 입력하면 `dog`로 찾습니다)
- 자동완성 (방향키와 Enter로 고를 수 있음)
- 상위 분류 12개로 묶은 라벨 색인과 라벨별 사진 수
- 전체 결과 수 표시, 24장씩 더 보기
- 사진 비율을 살린 결과 격자
- 사진 상세 패널: MongoDB 문서 정보와 연결된 라벨, 라벨을 누르면 그 라벨로 다시 검색
- 상단에 MongoDB와 Elasticsearch 연결 상태 표시
- 주소에 검색어가 남아서(`?q=dog`) 그대로 공유할 수 있음

| 첫 화면 | 상세 패널 |
| --- | --- |
| ![첫 화면](docs/screenshots/01-home.jpg) | ![상세 패널](docs/screenshots/03-detail.jpg) |

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 백엔드 | Python 3.13, FastAPI, Uvicorn, PyMongo, elasticsearch-py 9 |
| 프론트엔드 | React 19, TypeScript, Vite, Pretendard 글꼴 |
| 저장소 | MongoDB 8.0 (단일 서버), Elasticsearch 9.3.2 (단일 노드, 보안 기능 켠 기본 설치) |
| 데이터 | COCO 2017 train annotation, 이미지 |

## 폴더 구조

```
image-search-system/
├── backend/
│   ├── app/
│   │   ├── main.py          # API 라우트 (검색, 라벨, 상세, 이미지 파일)
│   │   ├── db.py            # MongoDB / Elasticsearch 연결
│   │   └── config.py        # 환경변수 읽기
│   ├── requirements.txt
│   └── .env.example         # 복사해서 .env 로 사용
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts           # 백엔드 호출
│   │   ├── data/cocoLabels.ts   # 라벨 80개의 상위 분류와 한국어 이름
│   │   └── components/      # 검색창, 라벨 색인, 결과 격자, 상세 패널, 연결 상태
│   └── vite.config.ts       # /api, /images 를 8000번으로 넘기는 프록시
├── scripts/
│   ├── load_coco_to_mongo.py      # COCO JSON → MongoDB 3개 컬렉션
│   ├── index_to_elasticsearch.py  # MongoDB → Elasticsearch
│   ├── download_coco.py           # COCO annotation과 앞 N장 이미지 내려받기
│   └── make_sample.py             # 저장소에 넣은 샘플을 만든 스크립트
├── demo/
│   ├── prac.ipynb           # 원래 프로젝트 노트북 (비밀번호만 환경변수로 바꿈)
│   └── README.md
├── data/sample/
│   ├── annotations/instances_sample.json  # 앞 200장의 annotation (적재에 필요한 필드만)
│   └── images/                            # 앞 200장 이미지 (약 31MB)
└── docs/screenshots/
```

## 실행 방법

macOS에서 MongoDB와 Elasticsearch를 직접 설치해서 확인했습니다. 저장소에는 샘플 200장이 들어 있어서, 전체 데이터를 받지 않아도 바로 화면까지 볼 수 있습니다.

### 1. MongoDB 실행

[MongoDB Community Server](https://www.mongodb.com/try/download/community)를 설치한 뒤 실행합니다.

```bash
mkdir -p ~/data/mongodb
mongod --dbpath ~/data/mongodb --port 27017
```

### 2. Elasticsearch 실행

[Elasticsearch 9.x](https://www.elastic.co/downloads/elasticsearch) 압축 파일을 받아 풀고 실행합니다. 처음 실행할 때 터미널에 `elastic` 계정 비밀번호가 나오니 적어 둡니다.

```bash
cd elasticsearch-9.3.2
xattr -d -r com.apple.quarantine .        # macOS에서 실행이 막힐 때
ES_JAVA_OPTS="-Xms512m -Xmx512m" ./bin/elasticsearch
```

비밀번호를 잊었다면 `./bin/elasticsearch-reset-password -u elastic`으로 다시 만들 수 있습니다.

### 3. 백엔드 설정과 데이터 적재

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env      # ES_PASSWORD 에 elastic 비밀번호를 적는다
cd ..
```

샘플 200장을 MongoDB에 넣고 Elasticsearch에 색인합니다.

```bash
python scripts/load_coco_to_mongo.py --annotations data/sample/annotations/instances_sample.json
```

```bash
python scripts/index_to_elasticsearch.py --recreate
```

### 4. 백엔드 실행

```bash
cd backend
uvicorn app.main:app --port 8000
```

`http://localhost:8000/docs`에서 API 문서를 볼 수 있고, `http://localhost:8000/api/health`에서 연결 상태를 확인할 수 있습니다.

### 5. 프론트엔드 실행

새 터미널에서 실행합니다.

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173`을 엽니다.

### 전체 10,000장으로 실행하기

COCO annotation(약 241MB)과 앞 10,000장의 이미지(약 1.6GB)를 내려받은 뒤 적재합니다. 이미지는 train2017 전체(약 18GB)를 받지 않고 annotation에 있는 주소로 필요한 것만 받습니다.

```bash
python scripts/download_coco.py --limit 10000
```

```bash
python scripts/load_coco_to_mongo.py --annotations data/coco/annotations/instances_train2017.json --limit 10000
```

```bash
python scripts/index_to_elasticsearch.py --recreate
```

그다음 `backend/.env`의 `IMAGE_DIR`를 `data/coco/train2017`로 바꾸고 백엔드를 다시 실행합니다. 원래 노트북의 실행 결과는 이미지 10,000장, 매핑 28,555건이었습니다.

### 원래 노트북(demo) 실행하기

`demo/prac.ipynb`는 원래 버전입니다. 위에서 받은 COCO 데이터를 `demo/`에 연결하고 `ES_PASSWORD` 환경변수를 넣은 뒤 주피터로 엽니다. 자세한 순서는 [demo/README.md](demo/README.md)에 있습니다.

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/health` | MongoDB·Elasticsearch 연결 상태와 문서 수 |
| GET | `/api/labels` | 라벨 80개와 라벨별 사진 수 (MongoDB 집계) |
| GET | `/api/search?label=dog&page=1&size=24` | 라벨로 검색 |
| GET | `/api/images/{mongo_id}` | 사진 한 장의 MongoDB 정보와 라벨 |
| GET | `/images/{file_name}` | 이미지 파일 (`IMAGE_DIR`에서 읽음) |

## 한계

- 사진의 내용을 비교하는 검색이 아니라, COCO에 달린 라벨로만 찾습니다. 라벨에 없는 물체나 색, 장면으로는 찾을 수 없습니다.
- 라벨은 COCO annotation을 그대로 씁니다. 예를 들어 도넛 접시 사진에 `dining table`이 붙어 있는 경우가 있습니다.
- 정확 일치 검색은 runtime 필드 스크립트로 처리해서, 문서가 훨씬 많아지면 느려질 수 있습니다. 그때는 `labels`에 keyword 필드를 추가해 다시 색인하는 편이 맞습니다.
- 라벨은 한 번에 하나만 검색합니다. 여러 라벨을 함께 포함한 사진 찾기는 없습니다.
- 한국어 이름은 화면에서만 바꿔 주는 것이라, 이름표에 없는 표현은 찾지 못합니다.
- MongoDB와 Elasticsearch 모두 단일 서버이고, API에 로그인이나 요청 제한이 없습니다. 로컬 실행용입니다.
- 로컬 Elasticsearch의 자체 서명 인증서를 쓰기 때문에 기본 설정은 인증서 검증을 끕니다. 인증서를 검증하려면 `ES_CA_CERTS`에 `config/certs/http_ca.crt` 경로를 적습니다.
- `download_coco.py`로 전체 10,000장을 내려받는 과정은 이 저장소를 정리하면서 다시 돌려 보지 않았습니다. 화면 확인은 과제 때 받아 둔 이미지로 했습니다.
- Docker 설정은 없습니다.

## 데이터 출처

이미지와 annotation은 [COCO 2017](https://cocodataset.org/)에서 가져왔습니다. annotation은 CC BY 4.0이고, 이미지는 Flickr 원본마다 라이선스가 다릅니다(`instances_sample.json`의 `license`, `flickr_url` 참고). 샘플 200장은 실행 확인용으로만 넣었습니다.
