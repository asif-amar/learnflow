"""
Unified LLM interface - switch between Claude and Gemini.
"""

import logging
import os
from dataclasses import dataclass
from typing import Union, Literal
from enum import Enum

logger = logging.getLogger(__name__)


class LLMProvider(str, Enum):
    CLAUDE = "claude"
    GEMINI = "gemini"


@dataclass
class LLMResponse:
    content: str
    input_tokens: int
    output_tokens: int
    provider: str


class LLMTool:
    """
    Unified LLM interface.

    Usage:
        llm = LLMTool(provider="gemini")  # or "claude"
        response = llm.generate(system_prompt="...", user_prompt="...")
    """

    def __init__(self, provider: Union[LLMProvider, str] = None):
        """
        Initialize with specified provider.
        If not specified, uses LLM_PROVIDER env var, defaults to 'gemini'.
        """
        if provider is None:
            provider = os.environ.get("LLM_PROVIDER", "gemini")

        self.provider = LLMProvider(provider)
        self._client = None

    @property
    def client(self):
        """Lazy load the client."""
        if self._client is None:
            if self.provider == LLMProvider.CLAUDE:
                from .claude_tool import ClaudeTool

                self._client = ClaudeTool()
            else:
                from .gemini_tool import GeminiTool

                self._client = GeminiTool()
        return self._client

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str = None,
        max_tokens: int = 1024,
        temperature: float = 0.7,
    ) -> LLMResponse:
        """
        Generate text with the configured LLM.

        If model is not specified, uses sensible defaults:
        - Claude: claude-3-haiku-20240307 (fast) or claude-sonnet-4-20250514 (quality)
        - Gemini: gemini-2.0-flash
        """
        # Default models per provider
        if model is None:
            if self.provider == LLMProvider.CLAUDE:
                model = "claude-haiku-4-5-20251001"
            else:
                model = "gemini-2.0-flash-lite"

        response = self.client.generate(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model,
            max_tokens=max_tokens,
            temperature=temperature,
        )

        logger.info(
            "LLM [%s/%s] tokens — in: %d, out: %d, total: %d",
            self.provider.value, model,
            response.input_tokens, response.output_tokens,
            response.input_tokens + response.output_tokens,
        )

        return LLMResponse(
            content=response.content,
            input_tokens=response.input_tokens,
            output_tokens=response.output_tokens,
            provider=self.provider.value,
        )


def get_llm(provider: str = None) -> LLMTool:
    """Factory function to get an LLM instance."""
    return LLMTool(provider=provider)
