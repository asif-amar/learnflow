import logging

from ..state import AgentState
from ..prompts.templates import TEXT_SLIDES_SYSTEM, TEXT_SLIDES_USER, render_prompt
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
        "slide_count": state["slide_count"],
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
    }
    slides = result.get("slides", [])

    logger.info("Generated '%s' — %d slides", content_plan["title"], len(slides))

    return {
        "content_plan": content_plan,
        "generated_slides": slides,
        "status": "saving",
    }
