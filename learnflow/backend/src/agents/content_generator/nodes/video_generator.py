import json
import logging

from ..state import AgentState
from ..prompts.templates import VIDEO_SCRIPT_SYSTEM, VIDEO_SCRIPT_USER, render_prompt
from ..tools.llm import get_llm
from ..tools.json_utils import extract_json
from src.tools.veo_tool import VeoTool

logger = logging.getLogger(__name__)

VIDEO_PROMPT_SYSTEM = """You are an expert at creating prompts for AI video generation.
You convert educational video scripts into concise, vivid visual prompts that work well
with text-to-video AI models. Focus on visual descriptions only — no text overlays,
no narration, no UI elements."""

VIDEO_PROMPT_USER = """Convert this educational video script into a SINGLE video generation prompt.

Topic: {topic_name}
Style: {style}
Script:
{script_json}

Create ONE prompt (80-120 words) that describes a continuous 8-second vertical video:
- Describe the visual scene, camera movement, and animation
- Make it educational and visually engaging
- Specify art style (animation, motion graphics, cinematic, etc.)
- Vertical 9:16 format for mobile
- No text, words, or UI elements in the video

Output ONLY the prompt text, nothing else."""


def generate_script(state: AgentState) -> dict:
    """Step 1: Generate the video script, then create an optimized video prompt."""
    llm = get_llm()

    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_count": state["slide_count"],
        "instructions": state.get("instructions") or "None",
        "content_plan": json.dumps(state["content_plan"], indent=2),
    }

    # Generate the text script
    system = render_prompt(VIDEO_SCRIPT_SYSTEM, variables)
    user = render_prompt(VIDEO_SCRIPT_USER, variables)

    response = llm.generate(
        system_prompt=system,
        user_prompt=user,
        max_tokens=1024,
    )

    script = extract_json(response.content)
    logger.info("Generated video script: '%s' (%ds)", script.get("title"), script.get("duration_seconds", 0))

    # Generate optimized video prompt from the script
    prompt_response = llm.generate(
        system_prompt=VIDEO_PROMPT_SYSTEM,
        user_prompt=VIDEO_PROMPT_USER.replace("{topic_name}", state["topic_name"])
            .replace("{style}", state["style"])
            .replace("{script_json}", json.dumps(script, indent=2)),
        max_tokens=300,
    )

    script["video_prompt"] = prompt_response.content.strip()
    logger.info("Optimized video prompt: %.100s...", script["video_prompt"])

    return {
        "generated_slides": [script],
        "status": "generating_video",
    }


async def generate_video(state: AgentState) -> dict:
    """Step 2: Generate actual video using Veo 2."""
    veo = VeoTool()
    script = state["generated_slides"][0]
    job_id = state["job_id"]

    video_url = veo.generate_video(
        prompt=script["video_prompt"],
        output_dir=f"public/posts/{job_id}",
        filename="video.mp4",
        duration_seconds="8",
    )

    logger.info("Video generated: %s", video_url)

    return {
        "generated_slides": [script],
        "media_urls": [video_url],
        "status": "saving",
    }
