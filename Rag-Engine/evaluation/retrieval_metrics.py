from statistics import mean

from evaluation.relevance import (
    evidence_matches,
    normalize_filename,
    normalize_text,
    page_matches,
)


def score_matches(match_ranks, matched_count, total_relevant, k):
    return {
        "hit_rate": int(bool(match_ranks)),
        "precision": len(match_ranks) / k,
        "recall": matched_count / total_relevant if total_relevant else 0.0,
        "rr": 1 / min(match_ranks) if match_ranks else 0.0,
    }


def average_metrics(scores):
    return {
        "hit_rate": mean(score["hit_rate"] for score in scores),
        "precision": mean(score["precision"] for score in scores),
        "recall": mean(score["recall"] for score in scores),
        "mrr": mean(score["rr"] for score in scores),
    }


def document_metrics(retrieved_docs, gold_doc, k):
    if k <= 0:
        raise ValueError("k must be positive")

    for rank, document in enumerate(retrieved_docs[:k], start=1):
        if document == gold_doc:
            return score_matches([rank], 1, 1, k)

    return score_matches([], 0, 1, k)


def calculate_metrics(retrieved, evidence, k=5, min_pair_coverage=None):
    if k <= 0:
        raise ValueError("k must be positive")

    relevant_pages = set()
    relevant_passages = set()
    matched_pages = set()
    matched_passages = set()
    page_ranks = set()
    passage_ranks = set()

    for item in evidence:
        page = (normalize_filename(item["doc_name"]), item["page"])
        text = normalize_text(item["text"])
        passage = (page, text)

        relevant_pages.add(page)
        if text:
            relevant_passages.add(passage)

        # Precision counts relevant chunks. Recall counts distinct targets.
        for rank, chunk in enumerate(retrieved[:k], start=1):
            if page_matches(chunk, item):
                page_ranks.add(rank)
                matched_pages.add(page)
                if evidence_matches(chunk, item, min_pair_coverage):
                    passage_ranks.add(rank)
                    matched_passages.add(passage)

    page_scores = score_matches(page_ranks, len(matched_pages), len(relevant_pages), k)
    evidence_scores = score_matches(passage_ranks, len(matched_passages), len(relevant_passages), k)

    return {
        "page_hit_rate": page_scores["hit_rate"],
        "page_precision": page_scores["precision"],
        "page_recall": page_scores["recall"],
        "page_rr": page_scores["rr"],
        "evidence_hit_rate": evidence_scores["hit_rate"],
        "evidence_precision": evidence_scores["precision"],
        "evidence_recall": evidence_scores["recall"],
        "evidence_rr": evidence_scores["rr"],
    }
