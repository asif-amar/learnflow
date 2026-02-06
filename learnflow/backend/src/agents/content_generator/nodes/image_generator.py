import asyncio
import json
import logging

from ..state import AgentState
from ..prompts.templates import (
    IMAGE_CAROUSEL_SYSTEM,
    IMAGE_CAROUSEL_USER,
    IMAGE_PROMPT_OPTIMIZE,
    render_prompt,
)
from ..tools.claude_tool import ClaudeTool
from ..tools.json_utils import extract_json
from src.tools.replicate_tool import ReplicateTool
from src.tools.storage_tool import StorageTool

logger = logging.getLogger(__name__)


def generate_slides(state: AgentState) -> dict:
    """Generate text content for image carousel."""
    claude = ClaudeTool()

    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_count": state["slide_count"],
        "instructions": state.get("instructions") or "None",
        "content_plan": json.dumps(state["content_plan"], indent=2),
    }

    system = render_prompt(IMAGE_CAROUSEL_SYSTEM, variables)
    user = render_prompt(IMAGE_CAROUSEL_USER, variables)

    response = claude.generate(
        system_prompt=system,
        user_prompt=user,
        model="claude-sonnet-4-20250514",
        max_tokens=2048,
    )

    slides = extract_json(response.content)
    logger.info("Generated %d image slide descriptions", len(slides))

    return {
        "generated_slides": slides,
        "status": "generating_images",
    }


async def generate_images(state: AgentState) -> dict:
    """Generate actual images for each slide (parallelized)."""
    claude = ClaudeTool()
    replicate = ReplicateTool()
    storage = StorageTool()

    slides = state["generated_slides"]
    job_id = state["job_id"]

    async def _process_slide(i: int, slide: dict) -> str:
        """Optimize prompt → generate image → upload. Returns permanent URL."""
        prompt_response = claude.generate(
            system_prompt="You create optimized image generation prompts.",
            user_prompt=render_prompt(
                IMAGE_PROMPT_OPTIMIZE,
                {
                    "description": slide["image_description"],
                    "topic_name": state["topic_name"],
                    "style": state["style"],
                },
            ),
            model="claude-haiku-4-5-20251001",
            max_tokens=256,
        )

        optimized_prompt = prompt_response.content.strip()

        temp_url = replicate.generate_image(
            prompt=optimized_prompt,
            aspect_ratio="9:16",
        )

        permanent_url = storage.upload_from_url(
            url=temp_url,
            key=f"posts/{job_id}/image_{i}.webp",
        )

        slide["image_url"] = permanent_url
        logger.info("Slide %d image ready: %s", i, permanent_url[:80])
        return permanent_url

    # Run all slides in parallel
    image_urls = await asyncio.gather(
        *[_process_slide(i, slide) for i, slide in enumerate(slides)]
    )

    return {
        "generated_slides": slides,
        "media_urls": list(image_urls),
        "status": "saving",
    }
