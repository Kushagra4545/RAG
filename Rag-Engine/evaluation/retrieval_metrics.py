from evaluation.relevance import (
    evidence_matches,
    normalize_filename,
    normalize_text,
    page_matches,
)


def score_matches(match_ranks, total_relevant):
    if not match_ranks:
        return {"hit_rate": 0, "recall": 0.0, "rr": 0.0}

    return {
        "hit_rate": 1,
        "recall": len(match_ranks) / total_relevant,
        "rr": 1 / min(match_ranks),
    }


def document_metrics(retrieved_docs, gold_doc, k):
    if k <= 0:
        raise ValueError("k must be positive")

    for rank, document in enumerate(retrieved_docs[:k], start=1):
        if document == gold_doc:
            return score_matches([rank], 1)

    return score_matches([], 1)


def calculate_metrics(retrieved, evidence, k=5):
    if k <= 0:
        raise ValueError("k must be positive")

    relevant_pages = set()
    relevant_passages = set()
    page_ranks = {}
    passage_ranks = {}

    for item in evidence:
        page = (normalize_filename(item["doc_name"]), item["page"])
        text = normalize_text(item["text"])
        passage = (page, text)

        relevant_pages.add(page)
        if text:
            relevant_passages.add(passage)

        # Count each page and passage only at its first matching rank.
        for rank, chunk in enumerate(retrieved[:k], start=1):
            if page_matches(chunk, item):
                page_ranks.setdefault(page, rank)
                if evidence_matches(chunk, item):
                    passage_ranks.setdefault(passage, rank)
                    break

    page_scores = score_matches(page_ranks.values(), len(relevant_pages))
    evidence_scores = score_matches(passage_ranks.values(), len(relevant_passages))

    return {
        "page_hit_rate": page_scores["hit_rate"],
        "page_recall": page_scores["recall"],
        "page_rr": page_scores["rr"],
        "evidence_hit_rate": evidence_scores["hit_rate"],
        "evidence_recall": evidence_scores["recall"],
        "evidence_rr": evidence_scores["rr"],
    }
