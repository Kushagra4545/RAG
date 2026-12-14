import re
import numpy as np

from rank_bm25 import BM25Okapi
from DataBase.vector_store import get_all_chunks


def tokenize(text):
    return re.findall(r"\b\w+\b", text.lower())

class BM25Retriever:

    def __init__(self):
        self.chunks = []
        self.tokenized_corpus = []
        self.bm25 = None

        self.build_index()

    def build_index(self):

        self.chunks = get_all_chunks()

        self.tokenized_corpus = [
            tokenize(chunk["content"])
            for chunk in self.chunks
        ]

        self.bm25 = None

        if self.chunks and any(self.tokenized_corpus):

            self.bm25 = BM25Okapi(
                self.tokenized_corpus,
                k1= 1.5,
                b=0.75
            )

        print(f"BM25 index built: {len(self.chunks)} chunks")

    def search(self, query, top_k= 5):

        if top_k <= 0:
            raise ValueError("top_k cannot be Zero or negative")

        if not self.bm25:
            return []

        query_tokens = tokenize(query)

        if not query_tokens:
            return []

        scores = self.bm25.get_scores(query_tokens)

        query_terms = set(query_tokens)

        ranked_indices = np.argsort(
            -scores, kind = "stable"
        )

        results = []

        for i in ranked_indices:

            if not query_terms.intersection(
                self.bm25.doc_freqs[i]
            ):
                continue

            results.append({
                **self.chunks[i],
                "bm25_score": float(scores[i])
            })

            if len(results) == top_k:
                break

        return results

    

