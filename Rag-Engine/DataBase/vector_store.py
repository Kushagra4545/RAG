import numpy as np

from DataBase.database import get_connection

def store_documents(file_name, chunks, embeddings, total_pages = None, file_hash = None):
    if len(chunks) != len(embeddings):
        raise ValueError("Chunks and embeddings are not of Same Size !!")

    with get_connection() as conn:
        with conn.cursor() as cur:

            #insert document
            cur.execute(
                """
                INSERT INTO documents (
                    file_name, file_hash, total_pages
                )
                VALUES (%s, %s, %s)
                RETURNING id
                """,
                (file_name, file_hash, total_pages)
            )

            document_id = cur.fetchone()[0]

            records = []

            for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
                records.append((
                    document_id,
                    i,
                    chunk.get("page"),
                    chunk["text"],
                    np.asarray(embedding, dtype= np.float32)
                ))

            #inserting Chunks 

            cur.executemany(
                """
                Insert Into chunks(
                    document_id, 
                    chunk_index,
                    page_number,
                    content,
                    embedding
                )
                Values (%s, %s, %s, %s, %s)
                """,
                records
            )

    return document_id

def delete_document(document_id):

    with get_connection() as conn:
        with conn.cursor() as cur:

            cur.execute(
                """
                DELETE FROM documents
                WHERE id = %s
                """,
                (document_id,)
            )

            return cur.rowcount > 0

