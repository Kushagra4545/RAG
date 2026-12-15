import hashlib

from DOC.prateek.corpus import CORPUS

from DataBase.database import initialize_database
from DataBase.vector_store import store_documents, document_exists

from ingest.chunker import chunk_pages
from ingest.embedder import generate_embedding


def ingest_corpus():

    initialize_database()

    for name, document in CORPUS.items():

        text = document["text"]

        file_hash = hashlib.sha256(
            text.encode("utf-8")
        ).hexdigest()

        if document_exists(file_hash):
            print("Already exists:", name)
            continue

        chunks = chunk_pages([(1, text)], name)

        if not chunks:
            print("Empty document:", name)
            continue

        texts = [chunk["text"] for chunk in chunks]

        embeddings = generate_embedding(texts)

        document_id = store_documents(
            file_name=name,
            chunks=chunks,
            embeddings=embeddings,
            total_pages=1,
            file_hash=file_hash
        )

        print("Ingested:", name)
        print("Document ID:", document_id)
        print("Total Chunks:", len(chunks))
        print("-" * 40)


if __name__ == "__main__":
    ingest_corpus()