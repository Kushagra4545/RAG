from DataBase.vector_store import (
    store_documents,
    calculate_file_hash,
    document_exists
)

from ingest.chunker import chunk_pages
from ingest.embedder import generate_embedding
from ingest.loader import load_file

from pathlib import Path

def ingest_document(pdf_path):

    file_hash = calculate_file_hash(pdf_path)

    if document_exists(file_hash):
        print("Document Already Exists !!")
        return None

    pdf_name = Path(pdf_path).name

    extracted_text = load_file(pdf_path)

    chunks = chunk_pages(extracted_text, pdf_name)
    if not chunks:
        raise ValueError("No readable text found.")

    texts = [chunk["text"] for chunk in chunks]

    embeddings = generate_embedding(texts)

    document_id = store_documents(
        file_name = Path(pdf_path).name,
        file_hash = file_hash,
        chunks = chunks,
        embeddings= embeddings
    )

    return document_id
