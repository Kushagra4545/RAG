
import json
import time

from pathlib import Path
from statistics import mean

from DataBase.database import initialize_database
from retrieval.retriever import retrieve

from evaluation.dataset_loader import load_dataset
from evaluation.retrieval_metrics import calculate_metrics


BASE_DIR = Path(__file__).parent

RESULT_DIR = BASE_DIR / "results"

DATASET = "fb_dev.json"

K_VALUES = [1, 3, 5, 10, 20]

VERSION = "baseline_v2"


def evaluate():

    initialize_database()

    dataset = load_dataset(DATASET)

    if not dataset:
        raise ValueError("Evaluation dataset is empty")

    results = []
    errors = []

    total = len(dataset)

    for index, item in enumerate(dataset, start=1):

        print(f"\n[{index}/{total}]")
        print("Question:", item["question"])

        try:

            # Measure retrieval latency
            start = time.perf_counter()

            retrieved = retrieve(
                item["question"],
                top_k=max(K_VALUES)
            )

            latency = time.perf_counter() - start

            # Calculate metrics for different K values
            scores = {}

            for k in K_VALUES:

                scores[f"@{k}"] = calculate_metrics(
                    retrieved,
                    item["evidence"],
                    k=k
                )

            result = {
                "id": item["id"],
                "question": item["question"],
                "ground_truth": item["evidence"],
                "retrieved_chunks": retrieved,
                "metrics": scores,
                "latency_seconds": latency
            }

            results.append(result)

            print(
                "Page Hit@5:",
                scores["@5"]["page_hit_rate"]
            )

            print(
                "Evidence Hit@5:",
                scores["@5"]["evidence_hit_rate"]
            )

            print(f"Latency: {latency:.3f}s")

        except Exception as error:

            errors.append({
                "id": item["id"],
                "error": str(error)
            })

            print("Evaluation failed:", error)

    if not results:
        raise RuntimeError(
            "No questions evaluated successfully"
        )

    # Aggregate scores across all questions
    summary = {}

    for k in K_VALUES:

        key = f"@{k}"

        metric_names = results[0]["metrics"][key].keys()

        summary[key] = {
            metric: mean(
                row["metrics"][key][metric]
                for row in results
            )
            for metric in metric_names
        }

        # Mean reciprocal rank
        summary[key]["page_mrr"] = (
            summary[key].pop("page_rr")
        )

        summary[key]["evidence_mrr"] = (
            summary[key].pop("evidence_rr")
        )

    latencies = [
        row["latency_seconds"]
        for row in results
    ]

    report = {
        "version": VERSION,
        "dataset": DATASET,
        "top_k_values": K_VALUES,
        "attempted": total,
        "evaluated": len(results),
        "failed": len(errors),
        "mean_latency_seconds": mean(latencies),
        "summary": summary,
        "results": results,
        "errors": errors
    }

    RESULT_DIR.mkdir(parents=True, exist_ok=True)

    output_path = (
        RESULT_DIR / f"{VERSION}.json"
    )

    output_path.write_text(
        json.dumps(report, indent=4, default=str),
        encoding="utf-8"
    )

    print("\n========== EVALUATION SUMMARY ==========")

    print(json.dumps(summary, indent=4))

    print(f"\nEvaluated: {len(results)}/{total}")
    print("Failed:", len(errors))

    print("Report saved to:", output_path)


if __name__ == "__main__":
    evaluate()
