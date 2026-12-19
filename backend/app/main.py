"""이미지 검색 API (FastAPI).

검색 흐름은 원래 노트북과 같다.
1) Elasticsearch `image_search_index`에서 labels 필드를 match 쿼리로 검색
2) 찾은 문서의 mongo_id로 MongoDB `image_data`에서 가로·세로 크기를 가져와 화면 배치에 사용
"""
import re

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from . import config
from .db import es_client, image_col, label_col, mapping_col

app = FastAPI(title="COCO 이미지 검색 API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["GET"],
    allow_headers=["*"],
)

FILE_NAME_RE = re.compile(r"^[0-9]{12}\.jpg$")

# 검색할 때만 쓰는 runtime 필드: _source.labels 의 값을 그대로 keyword 로 꺼낸다
EXACT_LABEL_RUNTIME = {
    "label_exact": {
        "type": "keyword",
        "script": {"source": "def v = params._source.labels; if (v != null) { for (def x : v) { emit(x.toString()); } }"},
    }
}


def image_url(file_name: str) -> str:
    return f"/images/{file_name}"


@app.get("/api/health")
def health():
    """MongoDB와 Elasticsearch 연결 상태, 문서 수."""
    result = {"mongo": {"ok": False}, "elasticsearch": {"ok": False}}
    try:
        result["mongo"] = {
            "ok": True,
            "database": config.MONGO_DB,
            "images": image_col().estimated_document_count(),
            "labels": label_col().estimated_document_count(),
            "mappings": mapping_col().estimated_document_count(),
        }
    except Exception as e:  # noqa: BLE001
        result["mongo"]["error"] = type(e).__name__
    try:
        es = es_client()
        count = es.count(index=config.ES_INDEX)["count"]
        result["elasticsearch"] = {"ok": True, "index": config.ES_INDEX, "documents": count}
    except Exception as e:  # noqa: BLE001
        result["elasticsearch"]["error"] = type(e).__name__
    result["image_dir_exists"] = config.IMAGE_DIR.is_dir()
    return result


@app.get("/api/labels")
def labels():
    """라벨 목록과 라벨별 이미지 수 (MongoDB label + image_label + image_data)."""
    pipeline = [
        # 지워진 이미지를 가리키는 매핑은 세지 않는다
        {"$lookup": {"from": "image_data", "localField": "image_id", "foreignField": "_id", "as": "img"}},
        {"$match": {"img.0": {"$exists": True}}},
        {"$group": {"_id": "$label_id", "count": {"$sum": 1}}},
    ]
    counts = {doc["_id"]: doc["count"] for doc in mapping_col().aggregate(pipeline)}
    items = [
        {"name": doc["label_name"], "count": counts.get(doc["_id"], 0)}
        for doc in label_col().find({}, {"label_name": 1})
    ]
    items.sort(key=lambda x: x["name"])
    return {"labels": items}


@app.get("/api/search")
def search(
    label: str = Query(..., min_length=1, max_length=50, description="검색할 라벨 (영어, 예: dog)"),
    page: int = Query(1, ge=1, le=400),
    size: int = Query(24, ge=1, le=100),
):
    """라벨로 이미지 검색.

    원래 노트북은 {"match": {"labels": 라벨}} 이었는데, labels 가 text 필드라서
    'dog' 를 찾으면 'hot dog' 사진도 함께 나왔다. 인덱스 매핑은 그대로 두고,
    match_phrase 로 후보를 좁힌 뒤 _source 의 라벨 값과 정확히 같은 문서만 남긴다.
    """
    query_label = " ".join(label.strip().lower().split())
    response = es_client().search(
        index=config.ES_INDEX,
        runtime_mappings=EXACT_LABEL_RUNTIME,
        query={
            "bool": {
                "must": [{"match_phrase": {"labels": query_label}}],
                "filter": [{"term": {"label_exact": query_label}}],
            }
        },
        from_=(page - 1) * size,
        size=size,
        track_total_hits=True,
    )
    hits = response["hits"]["hits"]
    total = response["hits"]["total"]["value"]

    # MongoDB에서 이미지 크기 가져오기
    ids = []
    for hit in hits:
        try:
            ids.append(ObjectId(hit["_source"]["mongo_id"]))
        except (InvalidId, KeyError, TypeError):
            pass
    sizes = {
        str(doc["_id"]): (doc.get("width"), doc.get("height"))
        for doc in image_col().find({"_id": {"$in": ids}}, {"width": 1, "height": 1})
    }

    results = []
    for hit in hits:
        src = hit["_source"]
        w, h = sizes.get(src.get("mongo_id"), (None, None))
        results.append(
            {
                "mongo_id": src.get("mongo_id"),
                "file_name": src.get("file_name"),
                "labels": sorted(src.get("labels", [])),
                "image_url": image_url(src.get("file_name", "")),
                "width": w,
                "height": h,
                "score": hit.get("_score"),
            }
        )
    return {"label": query_label, "total": total, "page": page, "size": size, "results": results}


@app.get("/api/images/{mongo_id}")
def image_detail(mongo_id: str):
    """이미지 한 장의 MongoDB 정보: image_data 문서 + image_label → label 로 이어진 라벨."""
    try:
        oid = ObjectId(mongo_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="mongo_id 형식이 올바르지 않습니다.")
    doc = image_col().find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="이미지를 찾을 수 없습니다.")
    label_ids = [m["label_id"] for m in mapping_col().find({"image_id": oid}, {"label_id": 1})]
    names = sorted(l["label_name"] for l in label_col().find({"_id": {"$in": label_ids}}))
    return {
        "mongo_id": str(doc["_id"]),
        "coco_image_id": doc.get("coco_image_id"),
        "file_name": doc.get("file_name"),
        "image_path": doc.get("image_path"),
        "width": doc.get("width"),
        "height": doc.get("height"),
        "source": doc.get("source"),
        "labels": names,
        "image_url": image_url(doc.get("file_name", "")),
    }


@app.get("/images/{file_name}")
def image_file(file_name: str):
    """IMAGE_DIR 안의 COCO 이미지 파일을 돌려준다."""
    if not FILE_NAME_RE.match(file_name):
        raise HTTPException(status_code=400, detail="파일 이름 형식이 올바르지 않습니다.")
    path = config.IMAGE_DIR / file_name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="이미지 파일이 없습니다. IMAGE_DIR 설정을 확인하세요.")
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=86400"})
