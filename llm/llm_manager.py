from langchain_core.language_models.chat_models import BaseChatModel
from langchain_ollama import ChatOllama

from config import settings


class LLMManager:
    """
    Creates and manages the application's language model (local Ollama by default).
    """

    @staticmethod
    def get_llm() -> BaseChatModel:
        """
        Returns the configured chat language model.
        """
        if settings.LLM_PROVIDER == "groq":
            if not settings.GROQ_API_KEY:
                raise ValueError(
                    "GROQ_API_KEY is not set. Add GROQ_API_KEY=gsk_... to your .env file."
                )
            from langchain_groq import ChatGroq

            return ChatGroq(
                model=settings.LLM_MODEL,
                temperature=settings.LLM_TEMPERATURE,
                api_key=settings.GROQ_API_KEY,
            )

        return ChatOllama(
            model=settings.OLLAMA_MODEL,
            base_url=settings.OLLAMA_BASE_URL,
            temperature=settings.LLM_TEMPERATURE,
        )
