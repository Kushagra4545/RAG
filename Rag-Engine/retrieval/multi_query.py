from retrieval.query_rewriter import rewrite_query
from retrieval.retriever import retrieve
from retrieval.hybrid_search import reciprocal_rank_fusion


def multi_query_search(query, top_k=20, candidate_k= 50, rrf_k=60):

    query = query.strip()

    if not query:
        return []

    rewritten_query = rewrite_query(query)

    original_results = retrieve(
        query, 
        strategy= "hybrid",
        top_k= top_k,
        candidate_k=candidate_k,
        rrf_k=rrf_k
    )

    #to avoid duplicate retrieval
    if not rewritten_query or rewritten_query == query:
        return original_results

    rewritten_results = retrieve(
        rewritten_query,
        strategy= "hybrid",
        top_k=top_k,
        candidate_k=candidate_k,
        rrf_k=rrf_k
    )

    #combined result
    combined_results = reciprocal_rank_fusion(
        [original_results, rewritten_results], 
        k=rrf_k,
        score_key="multi_query_score"
    )

    #final result after fusion
    return combined_results[:top_k]

    