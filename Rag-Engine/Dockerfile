FROM python:3.13-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/opt/models \
    TESSDATA_PREFIX=/usr/share/tesseract-ocr/5/tessdata

RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 tesseract-ocr-eng \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --index-url https://download.pytorch.org/whl/cpu "torch>=2.6,<3" \
    && pip install -r requirements.txt && pip check

# Cache the same models used by ingestion and retrieval before serving requests.
COPY ingest/embedder.py ingest/
COPY retrieval/reranker.py retrieval/
RUN python -c "import ingest.embedder; from retrieval.reranker import get_ranker; get_ranker()"

ENV HF_HUB_OFFLINE=1
COPY . .
USER 10001
CMD ["sh", "-c", "exec uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
