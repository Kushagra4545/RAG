import numpy as np
import hashlib
from psycopg.rows import dict_row

from DataBase.database import connect_db, get_connection

def list_documents():
    with connect_db() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute("""
            SELECT d.id, d.file_name, count(c.id) AS chunks
            FROM documents d LEFT JOIN chunks c ON c.document_id = d.id
            GROUP BY d.id ORDER BY d.id DESC
        """)
        return cur.fetchall()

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

def calculate_file_hash(pdf_path):

    sha256 = hashlib.sha256()

    with open(pdf_path, "rb") as file:

        for block in iter(lambda: file.read(65536), b""):
            sha256.update(block)

    return sha256.hexdigest()

def document_exists(file_hash):

    with get_connection() as conn:
        with conn.cursor() as cur:

            cur.execute(
                """
                SELECT EXISTS (
                    SELECT 1 FROM documents
                    WHERE file_hash = %s
                )
                """,
                (file_hash,)
            )

            return cur.fetchone()[0]


#needed for BM25 algo but we do not need Embeddings
def get_all_chunks():

    with get_connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:

            cur.execute(
                """
                SELECT
                    c.id AS chunk_id,
                    c.document_id,
                    d.file_name AS file_name,
                    c.content,
                    c.page_number
                FROM chunks AS c
                JOIN documents as d
                ON d.id = c.document_id
                ORDER BY c.id
                """
            )

            return cur.fetchall()
        
