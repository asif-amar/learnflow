import os
from anthropic import Anthropic
from dataclasses import dataclass


@dataclass
class ClaudeResponse:
    content: str
    input_tokens: int
    output_tokens: int


class ClaudeTool:
    """Simple wrapper for Claude API."""

    def __init__(self):
        api_key = os.environ.get("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY environment variable not set")
        self.client = Anthropic(api_key=api_key)

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str = "claude-haiku-4-5-20251001",
        max_tokens: int = 1024,
        temperature: float = 0.7,
    ) -> ClaudeResponse:
        """
        Generate text with Claude.

        Uses sync client for simplicity. We'll make it async later if needed.
        """
        response = self.client.messages.create(
            model=model,
            max_tokens=max_tokens,
            temperature=temperature,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )

        return ClaudeResponse(
            content=response.content[0].text,
            input_tokens=response.usage.input_tokens,
            output_tokens=response.usage.output_tokens,
        )
