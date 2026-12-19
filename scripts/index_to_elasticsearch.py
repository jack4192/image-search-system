"""MongoDB → Elasticsearch 색인.

원래 노트북의 'MongoDB → Elasticsearch 전송' 셀을 스크립트로 옮긴 것이다.
- label_id → label_name 변환표를 만들고
- image_label 매핑으로 이미지별 라벨을 모은 뒤
- 이미지마다 {mongo_id, file_name, image_path, labels} 문서를 색인한다.

다시 실행해도 문서가 겹치지 않도록 문서 id 를 mongo_id 로 둔다.

사용 예:
    python scripts/index_to_elasticsearch.py
    python scripts/index_to_elasticsearch.py --recreate   # 인덱스를 지우고 새로 만든다
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app import config  # noqa: E402
from app.db import es_client, image_col, label_col, mapping_col  # noqa: E402

INDEX_MAPPINGS = {
    "properties": {
        "mongo_id": {"type": "keyword"},
        "file_name": {"type": "keyword"},
        "image_path": {"type": "keyword"},
        "labels": {"type": "text"},
    }
}


def main() -> None:
    parser = argparse.ArgumentParser(description="MongoDB 데이터를 Elasticsearch에 색인")
    parser.add_argument("--recreate", action="store_true", help="기존 인덱스를 지우고 새로 만든다")
    args = parser.parse_args()

    es = es_client()
    index = config.ES_INDEX
    print(f"Elasticsearch: {config.ES_URL} / index: {index}")

    if args.recreate and es.indices.exists(index=index):
        es.indices.delete(index=index)
        print("기존 인덱스 삭제")

    # 인덱스 생성: 원래 보고서의 매핑과 같다 (labels 만 text 로 검색 대상)
    if not es.indices.exists(index=index):
        es.indices.create(index=index, mappings=INDEX_MAPPINGS)
        print("인덱스 생성")

    # label_id → label_name
    label_map = {label["_id"]: label["label_name"] for label in label_col().find()}

    # image_id → labels
    image_labels_map: dict = {}
    for mapping in mapping_col().find():
        label_name = label_map.get(mapping["label_id"])
        if label_name is None:
            continue
        image_labels_map.setdefault(mapping["image_id"], []).append(label_name)

    count = 0
    for img in image_col().find():
        mongo_id = str(img["_id"])
        doc = {
            "mongo_id": mongo_id,
            "file_name": img.get("file_name"),
            "image_path": img.get("image_path"),
            "labels": sorted(set(image_labels_map.get(img["_id"], []))),
        }
        es.index(index=index, id=mongo_id, document=doc)
        count += 1

    es.indices.refresh(index=index)
    print(f"Elasticsearch에 {count}개 데이터 저장 완료")


if __name__ == "__main__":
    main()
