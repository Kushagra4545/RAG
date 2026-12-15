from retrieval.retriever import retrieve
from generation.context_builder import build_context
from generation.prompt import build_prompt
from generation.generator import generate_answer

def rag(query, top_k= 5, strategy= "rerank"):
    #retrieve top k chunks
    #using hybrid + cross encoder and re ranking
    chunks = retrieve(
        query, 
        top_k, 
        strategy= strategy
    )

    if not chunks:
        return {
            "answer": "No relevant Document Found !!",
            "sources": []
        }

    #build context
    context = build_context(chunks)

    #construct prompt
    messages = build_prompt(query, context)

    #generate answer
    answer = generate_answer(messages)

    results = {
        "answer": answer,
        "sources": chunks
    }

    return results
