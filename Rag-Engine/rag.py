from retrieval.retriever import retrieve
from retrieval.reranker import rerank
from retrieval.multi_query import multi_query_search

from generation.context_builder import build_context
from generation.prompt import build_prompt
from generation.generator import generate_answer

def rag(query, top_k= 5, use_multi_query= True):

    query = query.strip()

    if not query:
        return {
            "answer": "Please enter a question",
            "sources": []
        }

    rerank_k = max(20, top_k)

    if use_multi_query:

        candidates = multi_query_search(
            query, 
            top_k=rerank_k,
            candidate_k=50
        )

    else:
        candidates = retrieve(
            query, 
            strategy= "hybrid",
            top_k=rerank_k,
            candidate_k=50
        )

    if not candidates:
        return {
            "answer": "No relevant Document Found !!",
            "sources": []
        }


    chunks = rerank(
        query, 
        candidates,
        top_k=top_k
    )
    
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
