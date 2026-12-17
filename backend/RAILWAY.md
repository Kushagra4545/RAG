# NoteWise Express API

Create a second service in the same Railway project and environment as **RAG**. Connect the same GitHub repository, select the `main` branch, and name the service `backend`.

| Setting | Value |
| --- | --- |
| Root directory | `/backend` |
| Config file path | `/backend/railway.toml` |
| Builder | Railpack |
| Replicas | 1 |

Railway supplies `PORT`. The config file starts Express with `npm start` and checks `/health`. Keep one replica because pending Google sign-ins and deletion confirmations live in memory.

## Variables

Use Railway reference variables to reuse the existing RAG service settings. Replace `RAG` with its exact service name if different. These references assume the RAG service has an explicit `PORT` variable.

```dotenv
NODE_ENV=production
DATABASE_URL=${{RAG.DATABASE_URL}}
RAG_ENGINE_URL=http://${{RAG.RAILWAY_PRIVATE_DOMAIN}}:${{RAG.PORT}}
AI_TOKEN=${{RAG.AI_TOKEN}}
```

Keep the Groq key on the RAG service. Keep the RAG service private. Only Express needs a public HTTPS domain for the Vercel proxy.

## Verification and frontend setup

1. Deploy and generate a public domain for Express. Open `https://<backend-domain>/health`. Expect HTTP 200 and `{"status":"ok"}`. This checks PostgreSQL and the private RAG health endpoint. Upload and ask a question to verify the shared token and Groq access.
2. Configure Vercel to rewrite `/api/:path*` to `https://<backend-domain>/api/:path*`. The browser should use the frontend origin for all API requests, including Google login.
3. To enable Google login, set `FRONTEND_URL` to the production HTTPS frontend origin, plus `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the backend. Register `https://<frontend-domain>/api/auth/google/callback` in Google Cloud. Redeploy Express.

Without `RAG_ENGINE_URL`, local development still launches Python automatically. Production serves benchmark scores from `src/routes/benchmarkSummary.json`. Refresh this snapshot when publishing updated scores. Keep raw benchmark results local.
