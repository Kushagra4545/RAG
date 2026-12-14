import json
from pathlib import Path
from statistics import mean

from DOC.prateek.corpus import CORPUS
from evaluation.retrieval_metrics import hit_at_k, ndcg_at_k, reciprocal_rank_at_k
from ingest.chunker import chunk_pages
from ingest.embedder import Model, generate_embedding, generate_query_embeddings

BASE_DIR = Path(__file__).resolve().parent
K_VALUES = (1, 3, 5)


def evaluate():
    dataset = json.loads((BASE_DIR / "dataset.json").read_text(encoding="utf-8"))

    if not dataset:
        raise ValueError("Empty Prateek dataset")
    
    for item in dataset:
        if item["gold_doc"] not in CORPUS:
            raise ValueError(f"Unknown document: {item['gold_doc']}")

    chunks = []

    for name, document in CORPUS.items():
        chunks.extend(chunk_pages([(1, document["text"])], name))

    embeddings = generate_embedding([chunk["text"] for chunk in chunks])

    results = []

    for item in dataset:

        query = generate_query_embeddings(item["question"])
        # Both embeddings are normalized. Rank documents by their best chunk.
        scores = embeddings @ query

        ranked = dict.fromkeys(chunks[i]["doc"] for i in scores.argsort()[::-1])

        docs = list(ranked)[:max(K_VALUES)]
        relevance = [int(doc == item["gold_doc"]) for doc in docs]
        metrics = {}

        for k in K_VALUES:
            metrics[f"@{k}"] = {
                "hit_rate": hit_at_k(relevance, k),
                "rr": reciprocal_rank_at_k(relevance, k),
                "ndcg": ndcg_at_k(relevance, 1, k),
            }

        results.append({**item, "retrieved_docs": docs, "metrics": metrics})

    summary = {}
    for k in K_VALUES:
        key = f"@{k}"
        summary[key] = {
            name: mean(row["metrics"][key][metric] for row in results)
            for name, metric in (("hit_rate", "hit_rate"), ("mrr", "rr"), ("ndcg", "ndcg"))
        }

    report = {
        "model": Model,
        "documents": len(CORPUS),
        "chunks": len(chunks),
        "evaluated": len(results),
        "summary": summary,
        "results": results,
    }

    output = BASE_DIR.parent / "results" / "prateek_dense.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(report, indent=4), encoding="utf-8")
    print(json.dumps(summary, indent=4))
    print("Report saved to:", output)


if __name__ == "__main__":
    evaluate()
