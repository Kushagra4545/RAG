import json
import time

from pathlib import Path

from DataBase.database import initialize_database
from ingest.ingest import ingest_document

BASE_DIR = Path(__file__).resolve().parent.parent

PDF_DIR = BASE_DIR / "DOC" / "financebench"

REPORT_PATH = (
    BASE_DIR / "evaluation" / "ingest_report.json"
)

def ingest_benchmark(pdf_dir=PDF_DIR, report_path=REPORT_PATH):

    initialize_database()

    pdf_files = sorted(
        path for path in pdf_dir.rglob("*")
        if path.is_file() and path.suffix.lower() == ".pdf"
    )

    total = len(pdf_files)

    if total == 0:
        print("No pdf file Found !!")
        return 

    print(f"\n Found {total} PDF documents !!")

    report = {
        "total_documents": total,
        "successful": [],
        "skipped": [],
        "failed": []
    }

    start_time = time.perf_counter()

    for index, pdf_path in enumerate(pdf_files, start= 1):
        print("\n" + "=" * 60)
        print(f"[{index}/{total}] {pdf_path.name}")
        print("=" * 60)

        document_start = time.perf_counter()

        try:

            document_id = ingest_document(pdf_path)

            elapsed = time.perf_counter() - document_start

            if document_id is None:

                report["skipped"].append({
                    "filename": pdf_path.name
                })

                print("Skipped: already ingested")

            else:

                report["successful"].append({
                    "filename": pdf_path.name,
                    "document_id": document_id,
                    "time_seconds": round(elapsed, 2)
                })

                print("Ingestion successful")
                print("Document ID:", document_id)
                print(f"Time taken: {elapsed:.2f} seconds")

        except Exception as error:

            report["failed"].append({
                "filename": pdf_path.name,
                "error": str(error)
            })

            print("Ingestion failed:", error)

        # Save progress after every document
        report_path.write_text(
            json.dumps(report, indent=4),
            encoding="utf-8"
        )

    total_time = time.perf_counter() - start_time

    report["total_time_seconds"] = round(total_time, 2)

    report_path.write_text(
        json.dumps(report, indent=4),
        encoding="utf-8"
    )

    print("\n========== INGESTION SUMMARY ==========")

    print("Total PDFs:", total)
    print("Successful:", len(report["successful"]))
    print("Skipped:", len(report["skipped"]))
    print("Failed:", len(report["failed"]))
    print(f"Total time: {total_time:.2f} seconds")
    print("Report saved to:", report_path)
    return report


if __name__ == "__main__":
    ingest_benchmark()
