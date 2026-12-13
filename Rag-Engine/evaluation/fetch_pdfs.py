"""Copies the PDFs listed in needed_pdfs.json into data/raw/.
Run from your repo root:  python fetch_pdfs.py
Needs git installed. Clones FinanceBench (shallow) into a temp folder, copies, deletes it."""
import json, shutil, subprocess, tempfile
from pathlib import Path

needed = json.load(open(Path(__file__).parent / "needed_pdfs.json"))
dest = Path("DOC/financebench"); dest.mkdir(parents=True, exist_ok=True)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["git", "clone", "--depth", "1",
                    "https://github.com/patronus-ai/financebench.git", tmp + "/fb"], check=True)
    for name in needed:
        src = Path(tmp) / "fb" / "pdfs" / f"{name}.pdf"
        shutil.copy(src, dest / src.name)
print(f"Copied {len(needed)} PDFs to {dest.resolve()}")
