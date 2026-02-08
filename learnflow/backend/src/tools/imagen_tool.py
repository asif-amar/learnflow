import base64
import io
import logging
import os
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)


class ImagenTool:
    """Generate images using Gemini's native image generation."""

    def __init__(self):
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY not set")
        self.client = genai.Client(api_key=api_key)

    def generate_image(self, prompt: str) -> str:
        """
        Generate an image and return it as a base64 data URI.
        Can be used directly in <img src="...">.
        """
        response = self.client.models.generate_content(
            model="gemini-2.5-flash-image",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            ),
        )

        for part in response.parts:
            if part.inline_data is not None:
                raw = part.inline_data.data
                mime = part.inline_data.mime_type or "image/png"
                b64 = base64.b64encode(raw).decode("utf-8")
                data_uri = f"data:{mime};base64,{b64}"
                logger.info("Generated image (%d KB)", len(b64) // 1024)
                return data_uri

        raise RuntimeError("Gemini returned no image in response")
