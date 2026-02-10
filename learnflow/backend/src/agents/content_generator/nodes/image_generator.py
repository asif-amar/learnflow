import asyncio
import json
import logging

from ..state import AgentState
from ..prompts.templates import (
    IMAGE_CAROUSEL_SYSTEM,
    IMAGE_CAROUSEL_USER,
    IMAGE_PROMPT_OPTIMIZE,
    render_prompt,
    build_slide_instruction,
    build_tone_instruction,
    build_hook_instruction,
    build_audience_instruction,
    build_keyword_instruction,
    build_series_instruction,
)
from ..tools.llm import get_llm
from ..tools.json_utils import extract_json
from src.tools.imagen_tool import ImagenTool

logger = logging.getLogger(__name__)


def generate_slides(state: AgentState) -> dict:
    """Generate text content for image carousel."""
    llm = get_llm()

    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_instruction": build_slide_instruction(state["slide_count"]),
        "tone_instruction": build_tone_instruction(state.get("tone")),
        "hook_instruction": build_hook_instruction(state.get("hook_type")),
        "audience_instruction": build_audience_instruction(state.get("target_audience")),
        "keyword_instruction": build_keyword_instruction(state.get("keywords")),
        "series_instruction": build_series_instruction(state.get("series_name"), state.get("series_part")),
        "instructions": state.get("instructions") or "None",
        "content_plan": json.dumps(state["content_plan"], indent=2),
    }

    system = render_prompt(IMAGE_CAROUSEL_SYSTEM, variables)
    user = render_prompt(IMAGE_CAROUSEL_USER, variables)

    response = llm.generate(
        system_prompt=system,
        user_prompt=user,
        max_tokens=2048,
    )

    result = extract_json(response.content)

    # Handle both old (list) and new (dict) formats for backward compatibility
    if isinstance(result, list):
        slides = result
        caption = ""
    else:
        slides = result.get("slides", [])
        caption = result.get("caption", "")

    # Enforce requested slide count (only when explicitly set)
    requested = state["slide_count"]
    if requested > 0 and len(slides) > requested:
        logger.warning("LLM returned %d image slides, truncating to %d", len(slides), requested)
        slides = slides[:requested]

    logger.info("Generated %d image slide descriptions. Caption: %.50s...", len(slides), caption)

    # Update content plan with the generated caption if present
    content_plan = state["content_plan"]
    if caption:
        content_plan["caption"] = caption

    return {
        "generated_slides": slides,
        "content_plan": content_plan,
        "status": "generating_images",
    }


async def generate_images(state: AgentState) -> dict:
    """Generate actual images for each slide (parallelized)."""
    llm = get_llm()
    imagen = ImagenTool()

    slides = state["generated_slides"]
    job_id = state["job_id"]

    async def _process_slide(i: int, slide: dict) -> str:
        """Optimize prompt → generate image → save locally. Returns URL path."""
        prompt_response = llm.generate(
            system_prompt="You create optimized image generation prompts.",
            user_prompt=render_prompt(
                IMAGE_PROMPT_OPTIMIZE,
                {
                    "description": slide["image_description"],
                    "topic_name": state["topic_name"],
                    "style": state["style"],
                },
            ),
            max_tokens=256,
        )

        optimized_prompt = prompt_response.content.strip()

        image_url = imagen.generate_image(prompt=optimized_prompt)

        slide["image_url"] = image_url
        logger.info("Slide %d image ready: %s", i, image_url)
        return image_url

    # Run all slides in parallel
    image_urls = await asyncio.gather(
        *[_process_slide(i, slide) for i, slide in enumerate(slides)]
    )

    return {
        "generated_slides": slides,
        "media_urls": list(image_urls),
        "status": "saving",
    }
