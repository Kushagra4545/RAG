# NoteWise

**[Open NoteWise](https://notewise-topaz.vercel.app/)** · [How it works](#how-it-works) · [Run locally](#run-locally)

Ask questions about your PDFs and text files, then open a numbered citation to check the answer against the original passage and page.

## Try it

1. [Sign up](https://notewise-topaz.vercel.app/#signup) or [sign in](https://notewise-topaz.vercel.app/#login).
2. Create a knowledge base for a course or project.
3. Upload a PDF or UTF-8 text file up to 25 MB. Wait for **Ready**.
4. Ask a question, open a citation, and try a follow-up in the same chat.

For example, upload operating systems notes and ask “What conditions can cause a deadlock?” Then ask “Which of those conditions does resource ordering prevent?”

## How it works

| Component | Role |
| --- | --- |
| [React frontend](frontend/) | Vite and Tailwind CSS power the dashboard, chat history, and source viewer. |
| [Express backend](backend/) | Manages sign-in, sessions, knowledge base ownership, and chat history. |
| [FastAPI retrieval service](Rag-Engine/) | Extracts text, builds embeddings, retrieves passages, and generates cited answers. |
| PostgreSQL with pgvector | Stores account data and gives each knowledge base a separate schema for its documents and vectors. |

NoteWise searches with the original question and a rewritten query. It combines vector and BM25 keyword rankings using reciprocal rank fusion, then reranks passages with a cross-encoder. Groq generates the answer using the selected passages.

### Retrieval results

The saved StudyRAG V2 run covers 80 answerable questions. These scores measure retrieval. They do not measure answer correctness.

| Top K | Document hit rate | Document recall | Page hit rate | Page recall |
| --- | ---: | ---: | ---: | ---: |
| 1 | 91.25% | 85.63% | 52.50% | 46.25% |
| 3 | 98.75% | 98.75% | 77.50% | 71.88% |
| 5 | 100% | 100% | 91.25% | 85.63% |

Document scores count distinct documents. Page scores use the first K retrieved chunks. The [aggregate results](backend/src/routes/benchmarkSummary.json) contain no questions, answers, or source passages.

## Privacy

Use documents you have permission to process. The hosted app stores extracted text, embeddings, chats, and citations in PostgreSQL. Groq receives the question for rewriting and selected passages for answer generation. Follow-ups can include excerpts from the previous two questions.

Removing a document excludes it from future searches. Saved chats can retain quoted passages. Use **Account settings** to delete chat history, documents, or your account.

## Run locally

Use Node.js 22.19 or later in the 22.x series, Python 3.13, PostgreSQL with pgvector, and a Groq API key. Run these commands in PowerShell from the repository root.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r Rag-Engine/requirements.txt
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
```

Create a private `.env` file at the repository root. Set `DATABASE_URL` to a direct PostgreSQL connection and `GROQ_API_KEY` to your own key. The database role needs permission to create schemas and tables. Enable the `vector` extension in that database. For scanned PDFs, install English Tesseract language data and set `TESSDATA_PREFIX` to the folder containing `eng.traineddata`.

```powershell
npm.cmd run build --prefix frontend
npm.cmd start --prefix backend
```

Open [the local app](http://127.0.0.1:3000). Express serves the built frontend and starts FastAPI automatically. The first upload or question can take longer while the models download. For live frontend edits, run `npm.cmd run dev --prefix frontend` in another terminal.

For optional Google sign-in, configure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server. Register the callback path `/api/auth/google/callback` on the exact origin you use to open the app.

## Deployment

The hosted frontend runs on Vercel. Express and FastAPI run in the same Railway environment and use Neon PostgreSQL. See the [RAG service guide](Rag-Engine/RAILWAY.md) and [Express guide](backend/RAILWAY.md). For your own deployment, set the Vercel root directory to `frontend` and update the [API rewrite](frontend/vercel.json) to your backend.

Keep credentials in server-side environment variables. Leave local configuration, document collections, private evaluation datasets, and raw reports out of Git.
