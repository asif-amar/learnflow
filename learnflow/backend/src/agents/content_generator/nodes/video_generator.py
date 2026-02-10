import json
import logging

from ..state import AgentState
from ..prompts.templates import (
    VIDEO_SCRIPT_SYSTEM,
    VIDEO_SCRIPT_USER,
    VIDEO_PROMPT_SYSTEM,
    VIDEO_PROMPT_USER,
    render_prompt,
    build_tone_instruction,
    build_hook_instruction,
    build_audience_instruction,
    build_keyword_instruction,
    build_series_instruction,
    build_duration_instruction,
    build_loop_instruction,
)
from ..tools.llm import get_llm
from ..tools.json_utils import extract_json
from src.tools.veo_tool import VeoTool

logger = logging.getLogger(__name__)


def generate_script(state: AgentState) -> dict:
    """Step 1: Generate the video script, then create an optimized video prompt."""
    llm = get_llm()

    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "tone_instruction": build_tone_instruction(state.get("tone")),
        "hook_instruction": build_hook_instruction(state.get("hook_type")),
        "audience_instruction": build_audience_instruction(state.get("target_audience")),
        "keyword_instruction": build_keyword_instruction(state.get("keywords")),
        "series_instruction": build_series_instruction(state.get("series_name"), state.get("series_part")),
        "duration_instruction": build_duration_instruction(state.get("video_duration")),
        "loop_instruction": build_loop_instruction(state.get("loop_type")),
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
    prompt_variables = {
        "topic_name": state["topic_name"],
        "style": state["style"],
        "loop_type": script.get("loop_type", "visual"),
        "script_json": json.dumps(script, indent=2),
    }

    prompt_response = llm.generate(
        system_prompt=VIDEO_PROMPT_SYSTEM,
        user_prompt=render_prompt(VIDEO_PROMPT_USER, prompt_variables),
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

    # Veo API only supports 5-8 second clips — clamp to that range
    # The script describes the full conceptual duration, but actual generation is always a short clip
    duration = min(max(state.get("video_duration") or 8, 5), 8)

    video_url = veo.generate_video(
        prompt=script["video_prompt"],
        output_dir=f"public/posts/{job_id}",
        filename="video.mp4",
        duration_seconds=str(duration),
    )

    logger.info("Video generated: %s", video_url)

    return {
        "generated_slides": [script],
        "media_urls": [video_url],
        "status": "saving",
    }
