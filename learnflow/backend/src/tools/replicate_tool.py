import os
import replicate


class ReplicateTool:
    """Wrapper for Replicate API (image generation)."""

    def __init__(self):
        api_token = os.environ.get("REPLICATE_API_TOKEN")
        if not api_token:
            raise ValueError("REPLICATE_API_TOKEN not set")
        self.client = replicate.Client(api_token=api_token)

    def generate_image(
        self,
        prompt: str,
        model: str = "black-forest-labs/flux-schnell",
        aspect_ratio: str = "9:16",
    ) -> str:
        """
        Generate an image and return the URL.

        Returns temporary URL - must download/upload to permanent storage.
        """
        output = self.client.run(
            model,
            input={
                "prompt": prompt,
                "aspect_ratio": aspect_ratio,
                "num_outputs": 1,
                "output_format": "webp",
                "output_quality": 90,
            },
        )

        # Output is a list of URLs
        if isinstance(output, list):
            return output[0]
        return output
