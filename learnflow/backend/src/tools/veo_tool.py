import os
import time
import logging
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)


class VeoTool:
    """Generate videos using Google Veo 2."""

    def __init__(self):
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY not set")
        self.client = genai.Client(api_key=api_key)

    def generate_video(
        self,
        prompt: str,
        output_dir: str,
        filename: str = "video.mp4",
        duration_seconds: str = "8",
        poll_interval: int = 15,
        max_wait: int = 300,
    ) -> str:
        """
        Generate a video from a text prompt and save locally.

        Args:
            prompt: Text description of the video to generate.
            output_dir: Directory to save the video file.
            filename: Output filename.
            duration_seconds: "4", "6", or "8".
            poll_interval: Seconds between status checks.
            max_wait: Max seconds to wait before timing out.

        Returns:
            URL path for serving (e.g. /public/posts/jobXYZ/video.mp4).
        """
        os.makedirs(output_dir, exist_ok=True)
        filepath = os.path.join(output_dir, filename)

        logger.info("Starting Veo generation (duration=%ss): %.100s...", duration_seconds, prompt)

        operation = self.client.models.generate_videos(
            model="veo-2.0-generate-001",
            prompt=prompt,
            config=types.GenerateVideosConfig(
                number_of_videos=1,
                duration_seconds=duration_seconds,
                aspect_ratio="9:16",
            ),
        )

        # Poll until complete
        elapsed = 0
        while not operation.done:
            if elapsed >= max_wait:
                raise TimeoutError(f"Veo generation timed out after {max_wait}s")
            logger.info("Veo generating... (%ds elapsed)", elapsed)
            time.sleep(poll_interval)
            elapsed += poll_interval
            operation = self.client.operations.get(operation)

        if not operation.response or not operation.response.generated_videos:
            raise RuntimeError("Veo returned no video")

        # Download and save
        video = operation.response.generated_videos[0]
        self.client.files.download(file=video.video)
        video.video.save(filepath)

        url = f"/{filepath}"
        logger.info("Video saved: %s (%ds elapsed)", url, elapsed)
        return url
