from pathlib import Path

from DataBase.database import initialize_database
from DataBase.vector_store import delete_document

from ingest.ingest import ingest_document
from retrieval.retriever import retrieve
from rag import rag

BASE_DIR = Path(__file__).resolve().parent
DOC_DIR = BASE_DIR / "DOC"

def main():
    #initializing database 
    initialize_database()

    print("\nRag Engine Started Successfully !!")

    while True:
        print("\n========== RAG ENGINE ==========")
        print("1. Ingest PDF")
        print("2. Ask a question")
        print("3. View documents")
        print("4. Delete document")
        print("5. Exit")
        print("================================")

        choice = input("enter Your Choice: ").strip()

        try:
            if choice == "1":

                file_name = input("Enter Pdf Name: ").strip()

                pdf_path = DOC_DIR / file_name

                if not pdf_path.is_file():
                    print("PDF file Not Found !!")
                    continue

                print("Ingesting Document....")

                document_id = ingest_document(pdf_path)

                print("Document Ingested Successfully !!")
                print("Document Id: ",document_id)

            elif choice == "2":

                query = input("Enter Your Question: ").strip()

                if not query:
                    print("Question Cannot be empty: ")
                    continue

                results = rag(query, top_k = 5)

                print("\n Answer: ", results["answer"])

                if not results["sources"]: 
                    print("No chunks Found")
                    continue

                print("\n Retrieved Chunks: ")

                for rank, result in enumerate(results["sources"], start=1):

                    print("\nRank:", rank)
                    print("Chunk ID:", result["chunk_id"])
                    print("Source:", result["file_name"])
                    print("Page:", result["page_number"])
                    print("Similarity:", result["similarity"])
                    print("Content:", result["content"])
                    print("-" * 50)

            elif choice == "3":

                document_id = int(
                    input("Enter document ID: ")
                )     

                confirm = input(
                    "Confirm Deletion (y/n): "
                ).strip().lower()

                if confirm == "y":

                    if delete_document(document_id):
                        print("Document Deleted Successfully")
                    else:
                        print("Document not Found")

        except Exception as e:
            print("Operation Failed : ", e)

if __name__ == "__main__":
    main()