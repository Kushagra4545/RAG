from ingest.embedder import generate_query_embeddings
from retrieval.vector_search import similarity_search

def retrieve(query, top_k = 5):

    query_embedding = generate_query_embeddings(query)

    results = similarity_search(
        query_embedding,
        top_k= 5
    )

    return results
