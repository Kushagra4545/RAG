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
                text = clean_text(page.get_text(sort=True))

                if not text and page.get_image_info():
                    try:
                        ocr = page.get_textpage_ocr(language="eng", dpi=300, full=True)
                    except RuntimeError as error:
                        raise RuntimeError(
                            f"OCR failed on page {number}. Check that TESSDATA_PREFIX "
                            "points to the folder containing eng.traineddata."
                        ) from error
                    text = clean_text(page.get_text(textpage=ocr, sort=True))

                if text:
                    pages.append([number, text])
        if not pages:
            raise ValueError("No readable text found in the PDF after extraction and OCR.")
        return pages

    raise ValueError(f"UnSupported file Type : {path.suffix}")
