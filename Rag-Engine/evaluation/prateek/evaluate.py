import json
import time

from pathlib import Path
from statistics import mean

from rag import rag

from evaluation.retrieval_metrics import (
    hit_at_k,
    reciprocal_rank_at_k,
    ndcg_at_k
)


BASE_DIR = Path(__file__).resolve().parent

DATASET_PATH = BASE_DIR / "dataset.json"
OUTPUT_PATH = BASE_DIR.parent / "results" / "final_result.json"

K_VALUES = [1, 3, 5]
TOP_K = max(K_VALUES)


def evaluate_rag():

    dataset = json.loads(
        DATASET_PATH.read_text(encoding="utf-8")
    )

    if not dataset:
        raise ValueError("Dataset is empty")

    results = []
    errors = []

    total = len(dataset)

    for index, item in enumerate(dataset, start=1):

        question = item["question"]
        gold_doc = item["gold_doc"]

        print(f"\n[{index}/{total}]")
        print("Question:", question)

        try:
            start = time.perf_counter()

            response = rag(
                question,
                top_k=TOP_K,
                use_multi_query=True
            )

            latency = time.perf_counter() - start

            answer = response["answer"]
            sources = response["sources"]

            if not answer or not answer.strip():
                raise ValueError("Empty generated answer")

            retrieved_docs = list(dict.fromkeys(
                source["file_name"]
                for source in sources
            ))

            relevance = [
                int(doc == gold_doc)
                for doc in retrieved_docs
            ]

            metrics = {}

            for k in K_VALUES:

                metrics[f"@{k}"] = {
                    "hit_rate": hit_at_k(relevance, k),
                    "rr": reciprocal_rank_at_k(relevance, k),
                    "ndcg": ndcg_at_k(relevance, 1, k)
                }

            results.append({
                "id": index,
                **item,
                "generated_answer": answer,
                "retrieved_docs": retrieved_docs,
                "sources": sources,
                "metrics": metrics,
                "latency_seconds": round(latency, 3)
            })

            print("Generated Answer:", answer)
            print("Expected Document:", gold_doc)
            print("Retrieved Documents:", retrieved_docs)
            print("Hit@5:", metrics["@5"]["hit_rate"])
            print("Latency:", round(latency, 3), "seconds")

        except Exception as error:

            errors.append({
                "id": index,
                "question": question,
                "error": str(error)
            })

            print("Evaluation failed:", error)

    summary = {}

    if results:

        for k in K_VALUES:

            key = f"@{k}"

            summary[key] = {
                "hit_rate": mean(
                    row["metrics"][key]["hit_rate"]
                    for row in results
                ),
                "mrr": mean(
                    row["metrics"][key]["rr"]
                    for row in results
                ),
                "ndcg": mean(
                    row["metrics"][key]["ndcg"]
                    for row in results
                )
            }

    report = {
        "dataset": "dataset.json",
        "strategy": "Multi-Query + Hybrid + Reranker",
        "top_k": TOP_K,
        "total_questions": total,
        "evaluated": len(results),
        "failed": len(errors),
        "average_latency_seconds": (
            round(mean(
                row["latency_seconds"]
                for row in results
            ), 3)
            if results else None
        ),
        "summary": summary,
        "results": results,
        "errors": errors
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    OUTPUT_PATH.write_text(
        json.dumps(
            report,
            indent=4,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )

    print("\n========== EVALUATION SUMMARY ==========")

    print(json.dumps(summary, indent=4))

    print("Total Questions:", total)
    print("Evaluated:", len(results))
    print("Failed:", len(errors))
    print("Report saved to:", OUTPUT_PATH)


if __name__ == "__main__":
    evaluate_rag()