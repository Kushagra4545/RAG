def build_context(chunks):

    context_parts = []

    for index, chunk in enumerate(chunks, start= 1):

        context = (
            f"[Source {index}]\n"
            f"Document: {chunk['file_name']}\n"
            f"Page: {chunk['page_number']}\n"
            f"Content: {chunk['content']}"
        )

        context_parts.append(context)

    return "\n\n".join(context_parts)

