import logging

from ..state import AgentState
from ..prompts.templates import PLANNER_SYSTEM, PLANNER_USER, render_prompt
from ..tools.llm import get_llm
from ..tools.json_utils import extract_json

logger = logging.getLogger(__name__)


def run(state: AgentState) -> dict:
    """
    Plans the content structure.
    Input: topic info, style, difficulty
    Output: content_plan with title, hook, key_points, conclusion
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

    system = render_prompt(PLANNER_SYSTEM, variables)
    user = render_prompt(PLANNER_USER, variables)

    response = llm.generate(
        system_prompt=system,
        user_prompt=user,
        max_tokens=512,
    )

    content_plan = extract_json(response.content)
    logger.info("Planned: '%s' (%d key points)", content_plan.get("title"), len(content_plan.get("key_points", [])))

    return {
        "content_plan": content_plan,
        "status": "generating",
    }
