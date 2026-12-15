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

### 3. Run the NoteWise web app

After steps 1 and 2, use Node.js 22.19+ and Python 3.13 from the project virtual environment. From the repository root, run

```powershell
.\.venv\Scripts\python -m pip install fastapi uvicorn python-multipart
npm.cmd ci --prefix frontend
npm.cmd ci --prefix backend
npm.cmd run build --prefix frontend
npm.cmd start --prefix backend
```

Open [NoteWise](http://127.0.0.1:3000). Express serves the build and starts FastAPI on loopback port 8000. For live UI edits, keep Express running and run `npm.cmd run dev --prefix frontend` in another terminal. Open the URL Vite prints.

Create an account, name a knowledge base, then upload a PDF or TXT file up to 25 MB. The first upload and question can take longer while models load. Follow-ups may include the first 200 characters of each of the last two questions from the same chat when searching and requesting an answer from Groq. Select **New chat** to start with no previous questions.

This setup is for local use. Accounts, sessions, knowledge base names, and conversations (including source excerpts) live in `backend/app.db`. Each web knowledge base uses a separate PostgreSQL schema, independent of CLI documents. Removing a document leaves previous answers and excerpts in chat history. The benchmark tab reads the optional local file `Rag-Engine/evaluation/results/final_result.json`.

#### Optional Google sign-in

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure the app branding and audience, then create an OAuth client of type **Web application**. If your testing settings restrict access, add your Google account as a test user.
2. Add the following **Authorized redirect URIs** for Express and Vite. Google requires the browser host and port to match the registered URI.

   ```text
   http://127.0.0.1:3000/api/auth/google/callback
   http://localhost:5173/api/auth/google/callback
   ```

3. Add these values to the existing project-root `.env` file. Keep them out of frontend code and version control.

   ```dotenv
   GOOGLE_CLIENT_ID=replace-with-your-web-client-id
   GOOGLE_CLIENT_SECRET=replace-with-your-web-client-secret
   ```

4. Restart the backend once and open [Sign in](http://127.0.0.1:3000/#login). **Continue with Google** appears on both account forms when both settings are present. Use the exact host and port registered in step 2.

Google sign-in requests only identity and email. NoteWise uses the Google account ID to recognize returning users and stores its own session. If you already registered the same email with a password, keep signing in with that password. Accounts are never merged automatically. See [Google's OpenID Connect setup guide](https://developers.google.com/identity/openid-connect/openid-connect) for provider settings.

### 4. Ingest a document and ask a question from the CLI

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
