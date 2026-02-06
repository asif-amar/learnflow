import os
import json
from anthropic import Anthropic
from dataclasses import dataclass
from typing import Union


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
        model: str = "claude-3-haiku-20240307",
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


def extract_json(text: str) -> Union[dict, list]:
    """
    Extract JSON from Claude's response.
    Simple version - just tries to parse. We'll make it robust later.
    """
    # Try direct parse first
    text = text.strip()

    # Remove markdown code blocks if present
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1])

    return json.loads(text)
