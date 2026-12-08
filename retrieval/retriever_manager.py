from langchain_core.vectorstores import VectorStoreRetriever
from langchain_huggingface import HuggingFaceEmbeddings

from config import settings
from vector_store.vector_store_manager import VectorStoreManager


class RetrieverManager:
    """
    Creates and manages the application's retriever.
    """

    @staticmethod
    def get_retriever(
        embedding_model: HuggingFaceEmbeddings,
        search_filter: dict | None = None,
    ) -> VectorStoreRetriever:
        """
        Loads the vector store and returns a retriever.
        """

        vector_store = VectorStoreManager.load(
            embedding_model=embedding_model
        )

        search_kwargs: dict = {
            "k": settings.RETRIEVER_K,
        }

        if settings.RETRIEVER_SEARCH_TYPE == "mmr":
            search_kwargs["fetch_k"] = settings.RETRIEVER_FETCH_K
            search_kwargs["lambda_mult"] = settings.RETRIEVER_LAMBDA

        if search_filter:
            search_kwargs["filter"] = search_filter

        retriever = vector_store.as_retriever(
            search_type=settings.RETRIEVER_SEARCH_TYPE,
            search_kwargs=search_kwargs,
        )

        return retriever