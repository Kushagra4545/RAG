import pymupdf
from pathlib import Path
from cleaner import clean_text
from chunker import chunk_pages
from embedder import generate_embedding, generate_query_embeddings
from cosine_similarity import cosine_similarity

def load_file(path):
    path = Path(path)
    #for text based 
    if path.suffix.lower() == ".txt":
        text = path.read_text(encoding="utf-8", errors= "replace")
        return [(1, text)]  #Whole text is Considered in One Page!!

    #for pdf based 
    if path.suffix.lower() == ".pdf":
        pages = []
        with pymupdf.open(path) as doc:
            for number, page in enumerate(doc, start = 1):
                text = page.get_text(sort = True).strip()
                text = clean_text(text)
                if text:
                    pages.append([number, text])
        return pages
    #for Scanned Pdf 
    raise ValueError(f"UnSupported file Type : {path.suffix}")

pages = load_file("../DOC/ASSIGNMENT.pdf")
chunks = chunk_pages(pages, "ASSIGNMENT.pdf")

# print(chunks[0]["doc"])
# print(chunks[0]["page"])
# print(chunks[0]["text"])
# print(len(chunks))
# print(f"Number of Pages : {len(pages)}")
# print(pages[0][1][:500])

query = "Convert integer decimal number to binary number. You are required to take input from a given input le and store results in output le"

embedding_vector_chunks = generate_embedding([chunk["text"] for chunk in chunks])
query_embedding = generate_query_embeddings(query)

similarity_vector = []

for embedding in embedding_vector_chunks:
    similarity = cosine_similarity(query_embedding, embedding)
    similarity_vector.append(similarity)

print(similarity_vector)