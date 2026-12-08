from langchain_groq import ChatGroq

from config import settings


class LLMManager:
    """
    Creates and manages the application's Groq language model.
    """

    @staticmethod
    def get_llm() -> ChatGroq:
        """
        Returns the configured Groq language model.
        """
        if not settings.GROQ_API_KEY:
            raise ValueError(
                "GROQ_API_KEY is not set. Add GROQ_API_KEY=gsk_... to your .env file."
            )

        return ChatGroq(
            model=settings.LLM_MODEL,
            temperature=settings.LLM_TEMPERATURE,
            api_key=settings.GROQ_API_KEY,
        )
