import json
import logging

from ..state import AgentState
from ..prompts.templates import TEXT_SLIDES_SYSTEM, TEXT_SLIDES_USER, render_prompt
from ..tools.llm import get_llm
from ..tools.json_utils import extract_json

logger = logging.getLogger(__name__)


def run(state: AgentState) -> dict:
    """
    Generates the actual slide content.
    Input: content_plan
    Output: generated_slides array
    """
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

    system = render_prompt(TEXT_SLIDES_SYSTEM, variables)
    user = render_prompt(TEXT_SLIDES_USER, variables)

    response = llm.generate(
        system_prompt=system,
        user_prompt=user,
        max_tokens=2048,
    )

    slides = extract_json(response.content)
    logger.info("Generated %d text slides", len(slides))

    return {
        "generated_slides": slides,
        "status": "saving",
    }
