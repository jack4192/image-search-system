"""저장소에 넣을 샘플 데이터 만들기.

COCO train2017 annotation 의 앞 N장(기본 200장)을 골라
- data/sample/annotations/instances_sample.json : 적재에 필요한 필드만 남긴 annotation
- data/sample/images/*.jpg                      : 해당 이미지 파일
을 만든다. 적재 스크립트가 쓰는 '앞에서부터 N장' 기준과 같은 순서다.

사용 예:
    python scripts/make_sample.py --annotations ~/coco/annotations/instances_train2017.json \
        --images ~/coco/train2017 --count 200
"""
import argparse
import json
import shutil
from pathlib import Path

REPO_DIR = Path(__file__).resolve().parent.parent


def main() -> None:
    parser = argparse.ArgumentParser(description="샘플 데이터 만들기")
    parser.add_argument("--annotations", required=True)
    parser.add_argument("--images", required=True, help="train2017 이미지 폴더")
    parser.add_argument("--count", type=int, default=200)
    parser.add_argument("--out", default=str(REPO_DIR / "data" / "sample"))
    args = parser.parse_args()

    with open(Path(args.annotations).expanduser(), "r", encoding="utf-8") as f:
        coco = json.load(f)

    images = coco["images"][: args.count]
    ids = {img["id"] for img in images}
    keep_img = ("id", "file_name", "width", "height", "license", "coco_url", "flickr_url")
    sample = {
        "info": coco.get("info", {}),
        "licenses": coco.get("licenses", []),
        "images": [{k: img.get(k) for k in keep_img} for img in images],
        "annotations": [
            {"id": a["id"], "image_id": a["image_id"], "category_id": a["category_id"]}
            for a in coco["annotations"]
            if a["image_id"] in ids
        ],
        "categories": coco["categories"],
    }

    out = Path(args.out)
    (out / "annotations").mkdir(parents=True, exist_ok=True)
    (out / "images").mkdir(parents=True, exist_ok=True)
    with open(out / "annotations" / "instances_sample.json", "w", encoding="utf-8") as f:
        json.dump(sample, f, ensure_ascii=False)

    src_dir = Path(args.images).expanduser()
    for img in images:
        shutil.copy2(src_dir / img["file_name"], out / "images" / img["file_name"])

    print(f"이미지 {len(images)}장, 객체 annotation {len(sample['annotations'])}개 저장: {out}")


if __name__ == "__main__":
    main()
