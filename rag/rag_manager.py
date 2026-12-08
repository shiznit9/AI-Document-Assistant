from langchain_classic.chains import create_retrieval_chain
from langchain_classic.chains.combine_documents import create_stuff_documents_chain
from langchain_huggingface import HuggingFaceEmbeddings

from embeddings.embedding_manager import EmbeddingManager
from llm.llm_manager import LLMManager
from prompts.prompt_manager import PromptManager
from retrieval.retriever_manager import RetrieverManager


class RAGManager:
    def __init__(self, embedding_model: HuggingFaceEmbeddings | None = None):
        self.embedding_model = embedding_model or EmbeddingManager.get_embedding_model()

        self.retriever = RetrieverManager.get_retriever(
            embedding_model=self.embedding_model
        )

        self.llm = LLMManager.get_llm()

        self.prompt = PromptManager.get_rag_prompt()

        self.document_chain = create_stuff_documents_chain(
            llm=self.llm,
            prompt=self.prompt,
        )

        self.rag_chain = create_retrieval_chain(
            retriever=self.retriever,
            combine_docs_chain=self.document_chain,
        )

    @staticmethod
    def _build_document_filter(document_names: list[str] | None) -> dict | None:
        if not document_names:
            return None
        cleaned = [name.strip() for name in document_names if name and name.strip()]
        if not cleaned:
            return None
        if len(cleaned) == 1:
            return {"document_name": cleaned[0]}
        return {"document_name": {"$in": cleaned}}

    def ask(
        self,
        question: str,
        document_names: list[str] | None = None,
    ) -> dict:
        """
        Answers a user's question using the RAG pipeline.

        Args:
            question: User's question.
            document_names: Optional list of document_name values to restrict retrieval.

        Returns:
            Dictionary containing the answer and retrieved source documents.
        """
        search_filter = self._build_document_filter(document_names)

        if search_filter:
            filtered_retriever = RetrieverManager.get_retriever(
                embedding_model=self.embedding_model,
                search_filter=search_filter,
            )
            chain = create_retrieval_chain(
                retriever=filtered_retriever,
                combine_docs_chain=self.document_chain,
            )
        else:
            chain = self.rag_chain

        response = chain.invoke(
            {
                "input": question,
            }
        )

        return {
            "answer": response["answer"],
            "sources": response["context"],
        }
