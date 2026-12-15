# RAG Chatbot

Ask questions about searchable PDFs, scanned PDFs, and UTF-8 text files. The chatbot combines semantic search with BM25 keyword search, reranks the passages, and asks Groq to answer with numbered citations. Each source includes the document name, page number, and passage text.

**Data flow:** PostgreSQL stores documents and embeddings locally. Embedding and reranking run on CPU. Groq receives the question for rewriting and the question plus selected passages for answer generation.

## Quick start

Use PowerShell from the repository root. You need Python (developed with 3.13), Docker Compose, and a Groq API key. The first run needs internet access to download the embedding and reranking models.

### 1. Install dependencies and start PostgreSQL

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install "psycopg[binary]" pgvector python-dotenv pymupdf numpy sentence-transformers rank-bm25 groq
docker compose up -d db
docker compose exec db pg_isready -U rag -d ragdb
```

Wait for `accepting connections`. [Docker Compose](docker-compose.yml) exposes PostgreSQL 16 with pgvector on host port `5433` and persists data in the `postgres_data` volume.

### 2. Configure the application

Create `.env` beside `docker-compose.yml`. Replace the API key placeholder and keep the file out of version control.

```dotenv
DATABASE_URL=postgresql://rag:YOUR_LOCAL_PASSWORD@localhost:5433/ragdb
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GROQ_REWRITE_MODEL=openai/gpt-oss-20b
```

If `GROQ_REWRITE_MODEL` is empty or missing, rewriting uses `GROQ_MODEL`. Restart the Python process after changing these values.

### 3. Ingest a document and ask a question

```powershell
Set-Location Rag-Engine
New-Item -ItemType Directory -Force DOC
python main.py
```

1. Place a PDF or a UTF-8 text file in `Rag-Engine/DOC/`. For scans, install Tesseract's English language data and set `TESSDATA_PREFIX` to the folder containing `eng.traineddata`. The loader runs local OCR on image pages with no extractable text.
2. Choose **1** and enter the filename, such as `handbook.pdf`. For a nested file, enter a path relative to `DOC`, such as `policies/handbook.pdf`.
3. Choose **2** and ask a question about the document. Match citations such as `[Source 1]` to the ranked passages printed below the answer.
4. Press **Ctrl+C** to stop the CLI.

> **CLI warning:** Option **3** is labeled “View documents” but opens the deletion prompt. Deletion requires confirmation. Options **4** and **5** have no handlers. Restart the chatbot after adding or deleting documents if you have already run a search, so BM25 rebuilds its cached index.

## How retrieval works

[Ingestion](Rag-Engine/ingest/ingest.py) checks the file hash for duplicates, splits each page into 220-word chunks with 40 words of overlap, and embeds them with `BAAI/bge-small-en-v1.5`. The [database schema](Rag-Engine/DataBase/schema.sql) stores 384-dimensional vectors alongside chunk text and page numbers.

For a default call to [`rag(question)`](Rag-Engine/rag.py), the pipeline runs these steps.

1. Rewrite the question with Groq. If the rewrite fails, is empty, or is unchanged, search only the original question.
2. For each distinct query, request up to 50 candidates each from pgvector cosine search and BM25. Merge the rankings using reciprocal rank fusion (RRF).
3. Fuse the original and rewritten rankings when both exist. Score up to 20 candidates against the original question with `cross-encoder/ms-marco-MiniLM-L6-v2`.
4. Send the five highest-ranked passages to the answer model. Return `answer` and `sources`.

### Test retrieval without calling Groq

Run the following from `Rag-Engine/` after ingestion. Replace the example question with one about your document.

```powershell
python -c "from retrieval.retriever import retrieve; print([r['file_name'] for r in retrieve('What is the leave policy?', strategy='rerank')])"
```

[`retrieve()`](Rag-Engine/retrieval/retriever.py) supports `vector`, `bm25`, `hybrid`, and `rerank`. For a generated answer without the rewrite call, use `rag(question, use_multi_query=False)` in Python.

## Evaluation

Run the commands below from `Rag-Engine/` with the virtual environment active. **All searches use every document in the configured database.** Use a separate database for each benchmark if you need comparable results. The local `DOC/` directory and generated `evaluation/results/` reports are excluded from Git.

### Prateek end-to-end benchmark

The [dataset](Rag-Engine/evaluation/prateek/dataset.json) contains 86 questions covering 18 documents. The ingestion script requires a local `DOC/prateek/corpus.py` defining `CORPUS`, a dictionary mapping each document name to a dictionary with a `text` field. A fresh clone includes the questions but omits this corpus.

```powershell
python -m evaluation.prateek.ingest_corpus
python -m evaluation.prateek.evaluate
```

The [evaluator](Rag-Engine/evaluation/prateek/evaluate.py) writes `evaluation/results/final_result.json` at the end of the run. **Back up an existing report before rerunning.** Each run starts from question one and replaces the previous report.

- Check `evaluated`, `failed`, and `errors` before interpreting the averages. Only successful questions contribute to the summary. A full run can make 86 rewrite calls and 86 answer calls before retries.
- Hit rate, MRR, and nDCG at ranks 1, 3, and 5 measure where the expected document appears. Review `generated_answer` against `ideal_answer` and `sources` to assess answer correctness.
- With just 18 single-chunk documents, the default 20-candidate pool lets the reranker see the entire corpus. This limits what the benchmark can tell you about the contribution of query rewriting and hybrid search.

### FinanceBench retrieval baseline

Place the matching PDFs in `DOC/financebench/`, then run the ingestion and evaluation modules.

```powershell
python -m evaluation.ingest_benchmark
python -m evaluation.evaluate_retrieval
```

The [baseline evaluator](Rag-Engine/evaluation/evaluate_retrieval.py) uses vector search on verified examples from `fb_dev.json` and writes `evaluation/results/baseline_v2.json`. A page hit requires the correct document and page. An exact evidence hit also requires the entire normalized evidence passage to fit inside one retrieved chunk, which can undercount long tables and passages spanning chunks.
