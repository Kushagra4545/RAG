# RAG Chatbot

## Planned folder structure

```text
Rag-Engine/
├── ingest/
│   ├── loader.py
│   ├── chunker.py
│   └── indexer.py
├── retrieval/
│   ├── vector.py
│   ├── bm25.py
│   ├── fusion.py
│   └── reranker.py
├── generation/
│   ├── prompt.py
│   └── llm.py
└── pipeline.py  # answer(question) -> {answer, sources}
```
