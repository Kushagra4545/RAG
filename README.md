# RAG Chatbot

## Project structure

```text
RAG-Chatbot/
├── .gitignore
├── docker-compose.yml
├── README.md
└── Rag-Engine/
    ├── main.py
    ├── rag.py
    ├── DataBase/
    │   ├── __init__.py
    │   ├── database.py
    │   ├── schema.sql
    │   └── vector_store.py
    ├── DOC/              # Local PDF files
    │   └── financebench/
    ├── evaluation/
    │   ├── __init__.py
    │   ├── datasets/
    │   │   ├── fb_dev.json
    │   │   ├── fb_gold.json
    │   │   └── fb_test.json
    │   ├── fetch_pdfs.py
    │   └── needed_pdfs.json
    ├── generation/
    │   ├── __init__.py
    │   ├── context_builder.py
    │   ├── generator.py
    │   └── prompt.py
    ├── ingest/
    │   ├── __init__.py
    │   ├── chunker.py
    │   ├── cleaner.py
    │   ├── embedder.py
    │   ├── ingest.py
    │   └── loader.py
    └── retrieval/
        ├── __init__.py
        ├── retriever.py
        └── vector_search.py
```
