#fixed size chunking
def chunk_pages(pages, doc_name, chunk_size=220, overlap=40):
    chunks = []
    for page_no, text in pages:
        words = text.split()
        step = chunk_size - overlap
        for start in range(0, len(words), step):
            piece = words[start: start+chunk_size]
            if not piece:
                break
            chunks.append({
                "doc": doc_name,
                "page": page_no,
                "chunk_index": len(chunks),
                "text": " ".join(piece)
            })
            if start + chunk_size >= len(words):
                break
    return chunks


