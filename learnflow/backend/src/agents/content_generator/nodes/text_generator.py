import logging

from ..state import AgentState
from ..prompts.templates import (
    TEXT_SLIDES_SYSTEM,
    TEXT_SLIDES_USER,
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

logger = logging.getLogger(__name__)


def run(state: AgentState) -> dict:
    """
    Single-call text slides generation.
    Plans and writes slides in one LLM call.
    Returns content_plan + generated_slides for persist node.
    """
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
    }

    system = render_prompt(TEXT_SLIDES_SYSTEM, variables)
    user = render_prompt(TEXT_SLIDES_USER, variables)

    response = llm.generate(
        system_prompt=system,
        user_prompt=user,
        max_tokens=1024,
    )

    result = extract_json(response.content)

    # Split into content_plan (for persist) and slides
    content_plan = {
        "title": result.get("title", state["topic_name"]),
        "hook": result.get("hook", ""),
        "hook_type": result.get("hook_type", ""),
        "hashtags": result.get("hashtags", []),
        "caption": result.get("caption", ""),
    }
    slides = result.get("slides", [])

    # Enforce requested slide count — LLM sometimes generates extra
    requested = state["slide_count"]
    if requested > 0 and len(slides) > requested:
        logger.warning("LLM returned %d slides, truncating to %d", len(slides), requested)
        slides = slides[:requested]

    logger.info("Generated '%s' — %d slides", content_plan["title"], len(slides))

    return {
        "content_plan": content_plan,
        "generated_slides": slides,
        "status": "saving",
    }
