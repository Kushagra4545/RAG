from functools import lru_cache
from sentence_transformers import CrossEncoder


MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def get_ranker():

    return CrossEncoder(
        MODEL_NAME,
        device="cpu",
        max_length=512
    )

def rerank(query, chunks, top_k=5):

    if top_k <= 0:
        raise ValueError("Top K must be positive!!!")

    if not chunks or not query.strip():
        return []

    model = get_ranker()

    pairs = [
        (query, chunks["content"])
        for chunk in chunks
    ]

    scores = model.predict(
        pairs, 
        batch_size=16,
        show_progress_bar= False
    )

    ranked_chunks = [
        {
            **chunk,
            "rerank_score": float(score)
        }
        for chunk, score in zip(chunks, scores)
    ]

    ranked_chunks.sort(
        key=lambda chunk: chunk["rerank_score"],
        reverse= True
    )

    return ranked_chunks[:top_k]
