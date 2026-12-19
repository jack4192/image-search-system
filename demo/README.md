# demo: 원래 프로젝트 노트북

분산처리기초 과제 때 만든 원래 버전입니다. 화면과 처리가 주피터 노트북 `prac.ipynb` 하나에 모두 들어 있습니다.
저장소 바깥 폴더(`backend/`, `frontend/`, `scripts/`)는 이 노트북을 바탕으로 다시 구성한 버전입니다.

## 노트북 내용

| 셀 | 하는 일 |
| --- | --- |
| c. python | MongoDB `image_db`에 연결하고, 이미지 하나와 라벨을 넣어 보는 테스트 |
| d. coco dataset | COCO annotation에서 앞 10,000장을 골라 `image_data`, `label`, `image_label` 컬렉션에 저장 |
| Elasticsearch 색인 | MongoDB 데이터를 이미지별 라벨로 묶어 `image_search_index`에 저장 |
| 검색과 시각화 | `match` 쿼리로 라벨을 검색하고 상위 10장을 matplotlib으로 표시 |

## 원본에서 바꾼 것

저장소에 올리면서 다음만 바꿨고, 코드의 나머지와 실행 결과는 과제 때 그대로입니다.

- 셀에 직접 적혀 있던 Elasticsearch 비밀번호를 환경변수 `ES_PASSWORD`로 바꿨습니다.
- 주석에 있던 개인 경로를 `/Users/사용자이름/...`으로 바꿨습니다.
- 색인 셀 출력에 1만 번 반복된 인증서 경고(InsecureRequestWarning)를 지웠습니다. 적재 결과와 검색 결과 그림 출력은 남겨 두었습니다.

## 실행 방법

노트북은 같은 폴더의 `annotations/instances_train2017.json`과 `train2017/`을 읽습니다. COCO 데이터는 저장소에 넣지 않았으니, 저장소 최상위에서 내려받은 뒤 이 폴더에 연결합니다.

```bash
python scripts/download_coco.py --limit 10000
```

```bash
ln -s ../data/coco/annotations demo/annotations && ln -s ../data/coco/train2017 demo/train2017
```

MongoDB와 Elasticsearch를 실행한 뒤(저장소 README의 실행 방법 1, 2단계), 비밀번호를 환경변수로 넣고 노트북을 엽니다.

```bash
cd demo && ES_PASSWORD=elastic비밀번호 jupyter notebook prac.ipynb
```

주의할 점:

- 색인 셀은 문서 id 없이 저장해서, 다시 실행하면 같은 문서가 한 번 더 들어갑니다.
- 검색 셀의 `match` 쿼리는 `dog`를 찾으면 `hot dog` 사진도 함께 찾습니다. 새 버전에서는 라벨이 정확히 같은 것만 찾도록 고쳤습니다.
