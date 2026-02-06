from ..state import AgentState
from ..prompts.templates import (
    IMAGE_CAROUSEL_SYSTEM,
    IMAGE_CAROUSEL_USER,
    IMAGE_PROMPT_OPTIMIZE,
    render_prompt,
)
from ..tools.claude_tool import ClaudeTool, extract_json
from src.tools.replicate_tool import ReplicateTool
from src.tools.storage_tool import StorageTool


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
        "content_plan": str(state["content_plan"]),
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

    return {
        "generated_slides": slides,
        "status": "generating_images",
    }


def generate_images(state: AgentState) -> dict:
    """Generate actual images for each slide."""
    claude = ClaudeTool()
    replicate = ReplicateTool()
    storage = StorageTool()

    slides = state["generated_slides"]
    job_id = state["job_id"]

    image_urls = []

    for i, slide in enumerate(slides):
        # Optimize the prompt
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
            model="claude-3-haiku-20240307",
            max_tokens=256,
        )

        optimized_prompt = prompt_response.content.strip()

        # Generate image
        temp_url = replicate.generate_image(
            prompt=optimized_prompt,
            aspect_ratio="9:16",
        )

        # Upload to permanent storage
        permanent_url = storage.upload_from_url(
            url=temp_url,
            key=f"posts/{job_id}/image_{i}.webp",
        )

        image_urls.append(permanent_url)

        # Update slide with image URL
        slide["image_url"] = permanent_url

    return {
        "generated_slides": slides,
        "media_urls": image_urls,
        "status": "saving",
    }
