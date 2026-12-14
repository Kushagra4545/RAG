import math
from evaluation.relevance import (
    normalize_filename,
    normalize_text,
    page_matches,
    evidence_matches
)

def hit_at_k(relevance, k):

    return int(any(relevance[:k]))

def reciprocal_rank_at_k(relevance, k):

    for rank, relevant in enumerate(
        relevance[:k], start=1
    ):
        if relevant:
            return 1/rank

    return 0.0

def precision_at_k(relevance, k):

    return sum(relevance[:k]) / k

def recall_at_k(matched_count, total_relevant):
    if total_relevant == 0:
        return 0.0

    return matched_count / total_relevant

def ndcg_at_k(relevance, total_relevant, k):

    dcg = sum(
        relevant / math.log2(rank + 1)
        for rank, relevant in enumerate(
            relevance[:k], start=1
        )
    )

    ideal_count = min(total_relevant, k)

    idcg = sum(
        1 / math.log2(rank + 1)
        for rank in range(1, ideal_count + 1)
    )

    return dcg / idcg if idcg > 0 else 0.0

def calculate_metrics(retrieved, evidence, k=5):

    if k <= 0:
        raise ValueError("k must be positive")

    retrieved = retrieved[:k]

    # Ground-truth unique pages
    relevant_pages = {
        (
            normalize_filename(item["doc_name"]),
            item["page"]
        )
        for item in evidence
    }

    # Ground-truth unique evidence entries
    relevant_evidence = {
        (
            normalize_filename(item["doc_name"]),
            item["page"],
            normalize_text(item["text"])
        )
        for item in evidence
        if normalize_text(item["text"])
    }

    matched_pages = set()
    matched_evidence = set()

    page_relevance = []
    evidence_relevance = []
    unique_page_relevance = []

    for chunk in retrieved:

        page_hits = set()
        evidence_hits = set()

        for item in evidence:

            page_key = (
                normalize_filename(item["doc_name"]),
                item["page"]
            )

            evidence_key = (
                *page_key,
                normalize_text(item["text"])
            )

            if page_matches(chunk, item):
                page_hits.add(page_key)

            if evidence_matches(chunk, item):
                evidence_hits.add(evidence_key)

        # Binary relevance for each retrieved chunk
        page_relevance.append(int(bool(page_hits)))

        evidence_relevance.append(
            int(bool(evidence_hits))
        )

        # Only reward the first occurrence for page nDCG
        new_pages = page_hits - matched_pages

        unique_page_relevance.append(
            int(bool(new_pages))
        )

        matched_pages.update(page_hits)
        matched_evidence.update(evidence_hits)

    return {

        # Page-level metrics
        "page_hit_rate": hit_at_k(page_relevance, k),

        "page_rr": reciprocal_rank_at_k(
            page_relevance, k
        ),

        "page_recall": recall_at_k(
            len(matched_pages),
            len(relevant_pages)
        ),

        "page_precision": precision_at_k(
            page_relevance, k
        ),

        "page_ndcg": ndcg_at_k(
            unique_page_relevance,
            len(relevant_pages),
            k
        ),

        # Strict evidence-level metrics
        "evidence_hit_rate": hit_at_k(
            evidence_relevance, k
        ),

        "evidence_rr": reciprocal_rank_at_k(
            evidence_relevance, k
        ),

        "evidence_recall": recall_at_k(
            len(matched_evidence),
            len(relevant_evidence)
        ),

        "evidence_precision": precision_at_k(
            evidence_relevance, k
        )
    }