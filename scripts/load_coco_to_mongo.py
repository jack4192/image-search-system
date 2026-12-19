"""COCO annotation JSON → MongoDB 3개 컬렉션(image_data, label, image_label) 적재.

원래 노트북(prac.ipynb)의 'd. coco dataset' 셀을 스크립트로 옮긴 것이다.
- 앞에서부터 N장(기본 10,000장)만 사용
- 라벨 80개를 먼저 label 컬렉션에 넣고
- 이미지마다 image_data 문서와 image_label 매핑을 넣는다 (이미 있으면 건너뜀)

사용 예:
    python scripts/load_coco_to_mongo.py --annotations data/sample/annotations/instances_sample.json
    python scripts/load_coco_to_mongo.py --annotations data/coco/annotations/instances_train2017.json --limit 10000
"""
import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app import config  # noqa: E402
from app.db import image_col, label_col, mapping_col  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="COCO 라벨을 MongoDB에 적재")
    parser.add_argument("--annotations", required=True, help="COCO instances JSON 경로")
    parser.add_argument("--limit", type=int, default=10000, help="앞에서부터 몇 장을 쓸지 (기본 10000)")
    parser.add_argument("--path-prefix", default="train2017", help="image_path 앞에 붙일 폴더 이름")
    args = parser.parse_args()

    print(f"MongoDB: {config.MONGO_URI} / DB: {config.MONGO_DB}")
    print(f"JSON 읽는 중: {args.annotations}")
    with open(args.annotations, "r", encoding="utf-8") as f:
        coco_data = json.load(f)

    all_images = coco_data["images"]
    annotations = coco_data["annotations"]
    categories = coco_data["categories"]

    # category_id -> label_name 변환표
    category_map = {cat["id"]: cat["name"] for cat in categories}

    # 앞에서 N개 이미지 선택
    selected_images = all_images[: args.limit]
    selected_image_ids = set(img["id"] for img in selected_images)

    # 선택된 이미지들의 라벨 모으기 (중복 방지를 위해 set)
    image_to_labels = defaultdict(set)
    for ann in annotations:
        image_id = ann["image_id"]
        if image_id in selected_image_ids:
            image_to_labels[image_id].add(category_map[ann["category_id"]])

    # label 컬렉션 미리 구축 (중복 없이)
    label_name_to_id = {}
    for label_name in sorted(set(category_map.values())):
        existing_label = label_col().find_one({"label_name": label_name})
        if existing_label:
            label_id = existing_label["_id"]
        else:
            label_id = label_col().insert_one({"label_name": label_name}).inserted_id
        label_name_to_id[label_name] = label_id

    # image_data + image_label 저장
    inserted_image_count = 0
    inserted_mapping_count = 0

    for img in selected_images:
        coco_image_id = img["id"]
        file_name = img["file_name"]
        image_path = f"{args.path_prefix}/{file_name}"

        # 이미지 중복 삽입 방지
        existing_image = image_col().find_one({"coco_image_id": coco_image_id})
        if existing_image:
            image_doc_id = existing_image["_id"]
        else:
            image_doc_id = image_col().insert_one(
                {
                    "coco_image_id": coco_image_id,
                    "file_name": file_name,
                    "image_path": image_path,
                    "width": img.get("width"),
                    "height": img.get("height"),
                    "source": "coco_train2017",
                }
            ).inserted_id
            inserted_image_count += 1

        for label_name in image_to_labels.get(coco_image_id, set()):
            label_id = label_name_to_id[label_name]
            # 매핑 중복 삽입 방지
            existing_mapping = mapping_col().find_one({"image_id": image_doc_id, "label_id": label_id})
            if not existing_mapping:
                mapping_col().insert_one({"image_id": image_doc_id, "label_id": label_id})
                inserted_mapping_count += 1

    print(f"이미지 삽입 수: {inserted_image_count}")
    print(f"매핑 삽입 수: {inserted_mapping_count}")
    print("완료")


if __name__ == "__main__":
    main()
