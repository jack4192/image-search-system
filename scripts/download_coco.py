"""COCO 2017 annotation 과 앞 N장의 train 이미지를 내려받는다.

train2017 전체(약 18GB)를 받지 않고, annotation 의 coco_url 로 필요한 이미지만 받는다.
- annotations_trainval2017.zip (약 241MB) → data/coco/annotations/instances_train2017.json
- 앞 N장(기본 10,000장, 약 1.6GB)       → data/coco/train2017/

사용 예:
    python scripts/download_coco.py --limit 10000
"""
import argparse
import json
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO_DIR = Path(__file__).resolve().parent.parent
ANN_URL = "http://images.cocodataset.org/annotations/annotations_trainval2017.zip"


def download(url: str, dest: Path) -> None:
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(url, timeout=60) as r, open(tmp, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
    tmp.rename(dest)


def main() -> None:
    parser = argparse.ArgumentParser(description="COCO 2017 데이터 내려받기")
    parser.add_argument("--limit", type=int, default=10000)
    parser.add_argument("--out", default=str(REPO_DIR / "data" / "coco"))
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()

    out = Path(args.out)
    ann_dir = out / "annotations"
    img_dir = out / "train2017"
    ann_dir.mkdir(parents=True, exist_ok=True)
    img_dir.mkdir(parents=True, exist_ok=True)

    ann_json = ann_dir / "instances_train2017.json"
    if not ann_json.exists():
        zip_path = out / "annotations_trainval2017.zip"
        if not zip_path.exists():
            print("annotation 압축 파일 내려받는 중 (약 241MB)")
            download(ANN_URL, zip_path)
        with zipfile.ZipFile(zip_path) as z:
            z.extract("annotations/instances_train2017.json", out)
        print(f"annotation 준비: {ann_json}")

    with open(ann_json, "r", encoding="utf-8") as f:
        images = json.load(f)["images"][: args.limit]

    todo = [img for img in images if not (img_dir / img["file_name"]).exists()]
    print(f"이미지 {len(images)}장 중 {len(todo)}장 내려받기")

    def fetch(img: dict) -> None:
        download(img["coco_url"], img_dir / img["file_name"])

    done = 0
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        for _ in pool.map(fetch, todo):
            done += 1
            if done % 500 == 0:
                print(f"  {done}/{len(todo)}")
    print("완료")


if __name__ == "__main__":
    main()
