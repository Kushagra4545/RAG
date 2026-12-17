# NoteWise — RAG chatbot

Create a knowledge base for a course or project, upload PDFs or text files, and ask questions about them. Open a citation to check the file name, page number, and passage behind an answer.

- **Frontend** — React, Vite, and Tailwind CSS in [frontend](frontend/).
- **Backend** — Node.js and Express in [backend](backend/). PostgreSQL stores accounts, sessions, knowledge base names, chats, and saved citations.
- **AI service** — FastAPI in [Rag-Engine](Rag-Engine/). Each web knowledge base has a separate PostgreSQL schema for document data and embeddings. Embedding and reranking run locally on CPU.

**What leaves your machine?** Groq receives the question for rewriting and the question plus selected passages for answer generation. Follow-ups can include the first 200 characters of each of the previous two questions in the same chat, subject to the 4,000-character question limit.

## Start an existing installation

From the repository root in Windows PowerShell, start Docker Desktop for local PostgreSQL. Skip Docker commands when using Neon. For a new installation, follow [First-time setup](#first-time-setup) first.

```powershell
docker compose up -d db
npm.cmd start --prefix backend
```

Open [NoteWise at 127.0.0.1:3000](http://127.0.0.1:3000). Keep the terminal open. Express serves the built frontend and starts FastAPI on port 8000 using the project’s `.venv`. **Start only one backend.** Running Uvicorn separately can cause a port conflict. Press **Ctrl+C** to stop the app.

## First-time setup

Use Windows PowerShell from the repository root. You’ll need Node.js 22.19+, Python 3.13, Docker with Compose, and a Groq API key. The first upload or question may take longer while the app downloads and loads the models.

### 1. Install dependencies

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install fastapi uvicorn python-multipart "psycopg[binary]" pgvector python-dotenv pymupdf numpy sentence-transformers rank-bm25 groq
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
```

### 2. Configure PostgreSQL and Groq

Express and FastAPI share `DATABASE_URL` in the root `.env`. For Neon, use the direct connection string with TLS enabled. The RAG engine sets a per-connection workspace search path. Use a database role that can create schemas and enable the `vector` extension. Skip the local Docker setup below.

For an existing SQLite installation, stop the app and run `node backend/migrate-sqlite.js` once after configuring PostgreSQL. It copies `backend/app.db` into empty application tables and preserves the SQLite file. Document data already in PostgreSQL must be transferred separately if you change PostgreSQL servers.

Git ignores `docker-compose.yml`. If it’s missing, create it in the repository root with the following contents. Replace `your_local_password` with the same password in both examples. If you already have a database, keep its existing credentials.

```yaml
services:
  db:
    image: pgvector/pgvector:pg16
    environment:
      POSTGRES_USER: rag
      POSTGRES_PASSWORD: your_local_password
      POSTGRES_DB: ragdb
    ports:
      - "127.0.0.1:5433:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

Create or update `.env` beside `docker-compose.yml`. Replace the API key placeholder and keep both files out of version control.

```dotenv
DATABASE_URL=postgresql://rag:your_local_password@localhost:5433/ragdb
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GROQ_REWRITE_MODEL=openai/gpt-oss-20b
```

If `GROQ_REWRITE_MODEL` is empty or missing, rewriting uses `GROQ_MODEL`. Restart the backend after changing `.env`.

### 3. Start the database and build the app

```powershell
docker compose up -d db
docker compose exec db pg_isready -U rag -d ragdb
```

Wait for `accepting connections`, then run these commands.

```powershell
npm.cmd run build --prefix frontend
npm.cmd start --prefix backend
```

Open [NoteWise](http://127.0.0.1:3000). For future sessions, use [Start an existing installation](#start-an-existing-installation).

## Chat with your documents

1. Select **Get started** and create an account, or **Sign in** if you already have one.
2. Under **Your knowledge bases**, enter a name such as `Operating Systems` and select **Create**.
3. In **Documents**, drop a PDF or UTF-8 TXT file up to 25 MB or select **browse**. Wait for **Ready**. Scanned PDFs need Tesseract English language data. Set `TESSDATA_PREFIX` to the folder containing `eng.traineddata` before starting the backend.
4. Ask a question about the file. Expand a numbered citation to read the original passage.
5. Use **New chat** to start fresh with the same documents. Reopen a conversation from the chat list or the **History** tab on mobile.

## Manage your data

Select your email or profile icon beside **Sign out** to open **Account settings**. Check the scope before confirming a deletion. These actions are permanent.

| Action | What gets removed | What stays |
| --- | --- | --- |
| **Documents** → × beside a file | One document from future searches | Saved chats and citations, including quoted text |
| **Dashboard** → trash icon beside **Open** | The selected knowledge base, its documents, and its chats | Other knowledge bases |
| **Account settings** → **Delete chat history** | Questions, answers, and saved citations across all knowledge bases | Documents and knowledge bases |
| **Account settings** → **Delete all documents** | Uploaded documents across all knowledge bases | Knowledge bases, chats, and saved citations |
| **Account settings** → **Delete account** | Your NoteWise account, sessions, knowledge bases, documents, and chats | Your Google account, if used for sign-in |

Account deletion requires two confirmations. Select **Continue**, type the email shown in the dialog, then select **Delete account**. This signs you out on all devices. If document cleanup fails, some files may already be gone. Restore the database and FastAPI connections before retrying.

## Development and troubleshooting

- **Live frontend edits** — Keep the backend running. In a second terminal, run `npm.cmd run dev --prefix frontend` and open the URL Vite prints. Rebuild with `npm.cmd run build --prefix frontend` to see changes on port 3000.
- **Port 3000 in use or WinError 10048 on port 8000** — Check for an existing instance with `Get-NetTCPConnection -State Listen -LocalPort 3000,8000`. Reuse the running app or stop the old server in its terminal with **Ctrl+C** before restarting.
- **No saved evaluation** — The **Benchmark** tab reads `Rag-Engine/evaluation/results/final_result.json`. See [Evaluation](#evaluation) to generate a report.

## Optional Google sign-in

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

## Optional command-line interface

The CLI uses a separate document collection from the web app. After setting up the database and `.env`, run these commands from the repository root.

```powershell
.\.venv\Scripts\Activate.ps1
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

Run the commands below from `Rag-Engine/` with the virtual environment active. Evaluation searches the CLI collection, which may include documents from earlier runs. Use a separate database for each benchmark if you need comparable results. The local `DOC/` directory and generated `evaluation/results/` reports are excluded from Git.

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
