import re
import unicodedata

PAGE_OFFSET = 0

def normalize_filename(filename):

    name = str(filename).replace("\\", "/")
    name = name.split("/")[-1]

    return name.casefold().removesuffix(".pdf")

def normalize_text(text):

    text = unicodedata.normalize("NFKC", text)
    text = text.casefold()

    text = re.sub(r"\s+", " ", text)

    return text.strip()

def page_matches(chunk, evidence):

    same_document =  (
        normalize_filename(chunk["file_name"]) == normalize_filename(evidence["doc_name"])
    )

    same_page = (
        chunk["page_number"] == evidence["page"] + PAGE_OFFSET
    )

    return same_document and same_page

def evidence_matches(chunk, evidence):

    if not page_matches(chunk, evidence):
        return False

    chunk_text = normalize_text(chunk["content"])
    evidence_text = normalize_text(evidence["text"])

    if not evidence_text:
        return False

    return evidence_text in chunk_text
