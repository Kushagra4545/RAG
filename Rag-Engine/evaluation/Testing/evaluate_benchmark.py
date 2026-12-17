import json
import sys
from pathlib import Path
from statistics import mean

TESTING_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(TESTING_DIR.parents[1]))

from evaluation.retrieval_metrics import average_metrics, calculate_metrics, score_matches
from retrieval.multi_query import multi_query_search
from retrieval.reranker import MODEL_NAME, rerank

QUESTIONS_PATH = TESTING_DIR / "questions.json"
OUTPUT_PATH = TESTING_DIR.parent / "results" / "dataset_final_report.json"
K_VALUES = (1, 3, 5, 10)
CANDIDATE_K = 50
POOL_SIZE = 20
MIN_PAIR_COVERAGE = 0.80


def score_question(item, chunks):
    # Rank distinct documents by their first reranked chunk.
    documents = list(dict.fromkeys(chunk["file_name"] for chunk in chunks))
    gold_docs = set(item["gold_docs"])
    evidence = [
        {**source, "page": source["page_number"]}
        for source in item["evidence"]
    ]

    scores = {}
    for k in K_VALUES:
        ranks = [
            rank for rank, name in enumerate(documents[:k], start=1)
            if name in gold_docs
        ]
        chunk_scores = calculate_metrics(chunks, evidence, k, min_pair_coverage=MIN_PAIR_COVERAGE)
        scores[f"@{k}"] = {
            "document": score_matches(ranks, len(ranks), len(gold_docs), k),
            "all_evidence_hit": int(chunk_scores["evidence_recall"] == 1),
        }
        for level in ("page", "evidence"):
            scores[f"@{k}"][level] = {
                metric: chunk_scores[f"{level}_{metric}"]
                for metric in ("hit_rate", "precision", "recall", "rr")
            }
    return scores


def summarize(results):
    summary = {}
    for k in K_VALUES:
        key = f"@{k}"
        scores = [row["metrics"][key] for row in results if row["answerable"]]
        summary[key] = {
            level: average_metrics([score[level] for score in scores])
            for level in ("document", "page", "evidence")
        }
        summary[key]["all_evidence_hit_rate"] = mean(
            score["all_evidence_hit"] for score in scores
        )
    return summary


def evaluate_benchmark():
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    if not any(item["answerable"] for item in questions):
        raise ValueError("No answerable questions in questions.json")

    results = []
    for index, item in enumerate(questions, start=1):
        question = item["question"]
        print(f"[{index}/{len(questions)}] {question}")

        # Multi-query search rewrites the query and fuses both hybrid rankings.
        candidates = multi_query_search(question, top_k=POOL_SIZE, candidate_k=CANDIDATE_K)
        if not candidates:
            raise RuntimeError(f"No retrieval candidates for {item['id']}. Check ingestion.")
        chunks = rerank(question, candidates, top_k=POOL_SIZE)
        results.append({
            **item,
            "used_rewrite": any("multi_query_score" in chunk for chunk in candidates),
            "retrieved_chunks": chunks,
            "metrics": score_question(item, chunks) if item["answerable"] else None,
        })

    report = {
        "dataset": QUESTIONS_PATH.name,
        "strategy": "multi_query_hybrid_rerank",
        "reranker": MODEL_NAME,
        "min_pair_coverage": MIN_PAIR_COVERAGE,
        "corpus": "all documents in the configured database",
        "candidate_k": CANDIDATE_K,
        "chunk_pool_size": POOL_SIZE,
        "total_questions": len(results),
        "answerable_questions": sum(row["answerable"] for row in results),
        "unanswerable_questions": sum(not row["answerable"] for row in results),
        "questions_with_rewrite": sum(row["used_rewrite"] for row in results),
        "summary": summarize(results),
        "results": results,
    }
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    print("Report saved to", OUTPUT_PATH)


if __name__ == "__main__":
    evaluate_benchmark()
