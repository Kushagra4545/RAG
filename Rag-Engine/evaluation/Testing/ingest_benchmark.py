import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from evaluation.ingest_benchmark import ingest_benchmark


if __name__ == "__main__":
    report = ingest_benchmark(
        BASE_DIR / "DOC" / "StudyRAG_Bench_V2",
        Path(__file__).with_name("ingest_report.json"),
    )
    if not report or report["failed"]:
        raise SystemExit(1)
