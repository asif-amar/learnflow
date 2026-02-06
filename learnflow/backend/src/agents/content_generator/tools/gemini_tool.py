import os
import json
from dataclasses import dataclass
from typing import Union

import google.generativeai as genai


@dataclass
class GeminiResponse:
    content: str
    input_tokens: int
    output_tokens: int


class GeminiTool:
    """Simple wrapper for Gemini API."""

    def __init__(self):
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY environment variable not set")
        genai.configure(api_key=api_key)

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str = "gemini-2.0-flash",
        max_tokens: int = 1024,
        temperature: float = 0.7,
    ) -> GeminiResponse:
        """
        Generate text with Gemini.

        Uses sync client for simplicity.
        """
        # Create the model with system instruction
        generation_config = genai.types.GenerationConfig(
            max_output_tokens=max_tokens,
            temperature=temperature,
        )

        model_instance = genai.GenerativeModel(
            model_name=model,
            system_instruction=system_prompt,
            generation_config=generation_config,
        )

        response = model_instance.generate_content(user_prompt)

        # Extract token counts
        input_tokens = 0
        output_tokens = 0
        if hasattr(response, "usage_metadata"):
            input_tokens = getattr(response.usage_metadata, "prompt_token_count", 0)
            output_tokens = getattr(
                response.usage_metadata, "candidates_token_count", 0
            )

        return GeminiResponse(
            content=response.text,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
        )


def extract_json_gemini(text: str) -> Union[dict, list]:
    """
    Extract JSON from Gemini's response.
    Same logic as Claude version.
    """
    text = text.strip()

    # Remove markdown code blocks if present
    if text.startswith("```"):
        lines = text.split("\n")
        # Remove first and last lines (```json and ```)
        text = "\n".join(lines[1:-1])

    return json.loads(text)
