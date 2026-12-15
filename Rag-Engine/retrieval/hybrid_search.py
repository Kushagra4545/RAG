from collections import defaultdict


def reciprocal_rank_fusion(rankings, k=60, score_key="rrf_score"):

    if k <= 0:
        raise ValueError("k must be positive")

    scores = defaultdict(float)
    chunks = {}

    for results in rankings:

        seen = set()

        for rank, chunk in enumerate(results, start= 1):

            chunk_id = chunk["chunk_id"]

            if chunk_id in seen:
                continue

            seen.add(chunk_id)

            scores[chunk_id] +=  1/(k + rank)

            if chunk_id not in chunks:
                chunks[chunk_id] = dict(chunk)
            else:
                chunks[chunk_id].update(chunk)


    ranked_ids = sorted(
        scores, 
        key = lambda cid: (-scores[cid], cid)
    )

    return [
        {
            **chunks[chunk_id],
            score_key: scores[chunk_id]
        }
        for chunk_id in ranked_ids
    ]

def hybrid_search(vector_results, bm25_results, top_k= 5, rrf_k = 60):

    if top_k <= 0:
        raise ValueError("Top k must be positive!!")

    results = reciprocal_rank_fusion(
        [vector_results, bm25_results],
        k= rrf_k
    )

    return results[:top_k]

