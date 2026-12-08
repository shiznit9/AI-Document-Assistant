from rag.rag_manager import RAGManager

rag = RAGManager()

while True:
    question = input("\nAsk a question (or type 'exit'): ").strip()

    if not question:
        continue

    if question.lower() == "exit":
        break

    try:
        response = rag.ask(question)
    except Exception as e:
        print(f"\nError generating answer: {e}")
        continue

    print("\nAnswer:")
    print(response["answer"])

    sources = {
        (
            doc.metadata.get("document_name", "unknown"),
            doc.metadata.get("page"),
        )
        for doc in response["sources"]
    }
    if sources:
        print("\nSources:")
        for name, page in sorted(sources, key=lambda x: (x[0], x[1] if isinstance(x[1], int) else -1)):
            page_info = f" (page {page + 1})" if isinstance(page, int) else ""
            print(f"  - {name}{page_info}")