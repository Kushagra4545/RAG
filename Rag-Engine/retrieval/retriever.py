from ingest.embedder import generate_query_embeddings
from retrieval.vector_search import similarity_search
from retrieval.bm25_search import BM25Retriever
from retrieval.hybrid_search import hybrid_search
from retrieval.reranker import rerank
from DataBase.database import workspace


_bm25 = None

def get_bm25():

    global _bm25

    if workspace.get():
        return BM25Retriever()

    if _bm25 is None:
        _bm25 = BM25Retriever()

    return _bm25

def refresh_bm25():

    global _bm25

    _bm25 = None


def retrieve(query, top_k = 5, strategy= "vector", candidate_k = 20, rrf_k = 60, rerank_k=20):

    if top_k <= 0 or candidate_k <= 0:
        raise ValueError("Retrieval limits must be positive!!!")

    if not query.strip():
        return []

    #for vector search
    if strategy == "vector":

        query_embedding = generate_query_embeddings(query)
        
        results = similarity_search(
            query_embedding,
            top_k= top_k     
        )
    
        return results

    elif strategy == "bm25":

        return get_bm25().search(
            query,
            top_k
        )

    elif strategy in ("hybrid", "rerank"):

        pool_size = (
            max(rerank_k, top_k)
            if strategy == "rerank"
            else top_k
        )

        candidate_k = max(candidate_k, pool_size)

        query_embedding = generate_query_embeddings(query)

        vector_results = similarity_search(
            query_embedding,
            candidate_k
        )

        bm25_results = get_bm25().search(
            query, 
            candidate_k
        )

        fused_chunks = hybrid_search(
            vector_results,
            bm25_results,
            top_k= pool_size,
            rrf_k= rrf_k
        )

        if strategy == "rerank":
            return rerank(query, fused_chunks, top_k)

        return fused_chunks
    
    else:

        raise ValueError(
            f"Invalid retrieval strategy !!"
        )
