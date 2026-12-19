"""MongoDB / Elasticsearch 연결.

컬렉션 이름과 인덱스 이름은 원래 노트북(prac.ipynb)과 같다.
- image_db.image_data  : 이미지 정보
- image_db.label       : 라벨 이름
- image_db.image_label : 이미지-라벨 매핑 (image_id, label_id)
- image_search_index   : mongo_id, file_name, image_path, labels
"""
import warnings
from functools import lru_cache

from elasticsearch import Elasticsearch
from pymongo import MongoClient

from . import config


@lru_cache
def mongo_client() -> MongoClient:
    return MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=3000)


def mongo_db():
    return mongo_client()[config.MONGO_DB]


def image_col():
    return mongo_db()["image_data"]


def label_col():
    return mongo_db()["label"]


def mapping_col():
    return mongo_db()["image_label"]


@lru_cache
def es_client() -> Elasticsearch:
    kwargs: dict = {"request_timeout": 5}
    if config.ES_PASSWORD:
        kwargs["basic_auth"] = (config.ES_USERNAME, config.ES_PASSWORD)
    if config.ES_URL.startswith("https"):
        if config.ES_CA_CERTS:
            kwargs["ca_certs"] = config.ES_CA_CERTS
        else:
            kwargs["verify_certs"] = config.ES_VERIFY_CERTS
            if not config.ES_VERIFY_CERTS:
                kwargs["ssl_show_warn"] = False
                warnings.filterwarnings("ignore", message="Unverified HTTPS request")
    return Elasticsearch(config.ES_URL, **kwargs)
