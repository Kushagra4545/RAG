import os
from hmac import compare_digest
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID

import pymupdf
from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from DataBase.database import prepare_workspace_schema, workspace
from DataBase.vector_store import delete_document, list_documents


async def select_workspace(base: UUID, authorization: str = Header(default="")):
    secret = os.getenv("AI_TOKEN")
    if not secret or not compare_digest(authorization.encode(), f"Bearer {secret}".encode()):
        raise HTTPException(403)
    name = "kb_" + base.hex
    await run_in_threadpool(prepare_workspace_schema, name)
    token = workspace.set(name)
    try:
        yield
    finally:
        workspace.reset(token)


app = FastAPI()
workspace_routes = APIRouter(prefix="/{base}", dependencies=[Depends(select_workspace)])


@app.get("/health")
def health():
    if not all(os.getenv(key, "").strip() for key in ("AI_TOKEN", "DATABASE_URL", "GROQ_API_KEY")):
        raise HTTPException(503, "Missing service configuration.")
    return {"status": "ok"}


@workspace_routes.get("/documents")
def documents():
    return list_documents()


@workspace_routes.post("/documents")
def upload(file: UploadFile):
    name = Path(file.filename or "").name
    if Path(name).suffix.lower() not in (".pdf", ".txt") or ":" in name:
        raise HTTPException(400, "Choose a PDF or TXT file.")
    if os.name == "nt" and os.path.isreserved(name):
        raise HTTPException(400, "Choose a PDF or TXT file.")
    if not file.size or file.size > 25 * 1024**2:
        raise HTTPException(400, "Choose a nonempty file up to 25 MB.")

    from ingest.ingest import ingest_document

    with TemporaryDirectory() as folder:
        path = Path(folder) / name
        try:
            path.write_bytes(file.file.read())
            if not ingest_document(path):
                raise HTTPException(409, "This file is already indexed.")
        except (ValueError, pymupdf.FileDataError, OSError) as error:
            raise HTTPException(400, "Could not read this document.") from error
    return list_documents()


@workspace_routes.delete("/documents/{document_id}")
def remove(document_id: int):
    if not delete_document(document_id):
        raise HTTPException(404, "Document already removed.")
    return list_documents()


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=4000)


@workspace_routes.post("/ask")
def ask(body: Question):
    from rag import rag

    if not list_documents():
        raise HTTPException(400, "Upload a document first.")
    result = rag(body.question)
    return {
        "answer": result["answer"],
        "sources": [
            {key: chunk[key] for key in ("file_name", "page_number", "content")}
            for chunk in result["sources"]
        ],
    }


app.include_router(workspace_routes)
