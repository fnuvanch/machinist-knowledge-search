from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db import Base, get_db
from app.main import app
from app.seed import seed_all
from app.services.vector_store import EngineeringVectorStore, set_vector_store


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_en101.db"
    engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TestingSession = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    Base.metadata.create_all(bind=engine)

    chroma_dir = tmp_path / "chroma_test"
    store = EngineeringVectorStore(
        persist_dir=str(chroma_dir),
        collection_name="test_en101_records",
        chroma_host="",
    )
    set_vector_store(store)

    db = TestingSession()
    seed_all(db, store, force=True)
    db.close()

    def _override_get_db():
        session = TestingSession()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()
