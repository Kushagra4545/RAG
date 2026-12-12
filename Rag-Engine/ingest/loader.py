import pymupdf
from pathlib import Path
from ingest.cleaner import clean_text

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

                #cleaning of text
                text = clean_text(text)
                
                if text:
                    pages.append([number, text])
        return pages
    #for Scanned Pdf 


    raise ValueError(f"UnSupported file Type : {path.suffix}")