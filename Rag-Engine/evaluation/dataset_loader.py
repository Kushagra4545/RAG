import json 
from pathlib import Path

DATASET_DIR = Path(__file__).parent / "datasets"

def load_dataset(file_name="fb_dev.json"):
    dataset_path = DATASET_DIR / file_name

    with open(dataset_path, encoding= "utf-8") as file:
        dataset = json.load(file)

    valid_samples = []

    for item in dataset:

        evidence = [
            source for source in item["evidence"]
            if source.get("verified") is True
        ]

        if not evidence:
            continue

        valid_samples.append({
            **item,
            "evidence": evidence
        })

    print("Total questions:", len(dataset))
    print("Valid questions:", len(valid_samples))
    print("Excluded questions:", len(dataset) - len(valid_samples))

    return valid_samples

