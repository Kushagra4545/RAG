# NoteWise RAG service

1. Create a Railway service named `rag-engine` from this repository. Set its root directory to `/Rag-Engine` and its config file path to `/Rag-Engine/railway.toml`.
2. Keep the service private. Leave the build and start command overrides empty. Railway detects the Dockerfile, which builds a CPU image with English OCR and both retrieval models.
3. Configure these variables in Railway before deploying. Keep secrets out of Git and the frontend.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Direct Neon PostgreSQL URL with TLS and workspace schema privileges |
| `GROQ_API_KEY` | Active Groq API key |
| `AI_TOKEN` | Random secret shared with Express. Generate once with `python -c "import secrets; print(secrets.token_hex(32))"` |
| `PORT` | Set to `8000` for a predictable private URL or use Railway's assigned port |
| `GROQ_MODEL` | Optional answer model, defaults to `openai/gpt-oss-120b` |
| `GROQ_REWRITE_MODEL` | Optional rewrite model, defaults to the answer model |

4. Deploy and check `/health`. It verifies required variables are present. It does not validate credentials or call external services.
5. Follow the [Express deployment guide](../backend/RAILWAY.md) to configure the private service URL and shared token. Workspace routes require `Authorization: Bearer <AI_TOKEN>`.

The Docker build needs access to PyTorch, PyPI and Hugging Face. One Uvicorn worker shares the cached models. Rebuild the image to update them.
