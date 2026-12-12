import numpy as np 

from DataBase.database import get_connection
from psycopg.rows import dict_row

def similarity_search(query_embedding, top_k = 5):

    with get_connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur: #row_factory=dict_row this converts the result into Dictionary datatype

            cur.execute(
                """
                SELECT 
                    chunks.id AS chunk_id,
                    documents.file_name,
                    chunks.content,
                    chunks.page_number,
                    1 - (embedding <=> %s) AS similarity
                
                FROM chunks
                JOIN documents
                ON documents.id = chunks.document_id

                ORDER BY embedding <=> %s

                LIMIT %s
                """,
                (
                    query_embedding, 
                    query_embedding,
                    top_k
                )
            )

            results = cur.fetchall()

    return results
