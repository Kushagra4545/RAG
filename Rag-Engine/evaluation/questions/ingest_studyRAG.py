import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from DataBase.database import initialize_database
from ingest.ingest import ingest_document


def ingest_studyrag():
    pdf_dir = BASE_DIR / "DOC" / "StudyRAG_Bench"
    pdf_files = sorted(pdf_dir.glob("*.pdf"))
    if not pdf_files:
        raise SystemExit(f"No PDFs found in {pdf_dir}")

    initialize_database()
    failures = 0
    for pdf_path in pdf_files:
        print(pdf_path.name)
        try:
            document_id = ingest_document(pdf_path)
            if document_id is not None:
                print(f"Ingested document {document_id}")
        except Exception as error:
            failures += 1
            print(f"Failed to ingest {pdf_path.name}: {error}", file=sys.stderr)

    if failures:
        raise SystemExit(f"{failures} PDF(s) failed to ingest.")


if __name__ == "__main__":
    ingest_studyrag()
