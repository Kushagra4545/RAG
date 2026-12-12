from sentence_transformers import SentenceTransformer

Model = "BAAI/bge-small-en-v1.5"

model = SentenceTransformer(Model, device = "cpu")

def generate_embedding(chunks):
    return model.encode(
        chunks, 
        batch_size= 32,
        normalize_embeddings= True,
        show_progress_bar= True
    )

def generate_query_embeddings(query):
    instructions = "Represent this sentence for searching relevant passages: "

    return model.encode(
        instructions + query,
        normalize_embeddings= True
    )