from ..state import AgentState
from ..prompts.templates import VIDEO_SCRIPT_SYSTEM, VIDEO_SCRIPT_USER, render_prompt
from ..tools.claude_tool import ClaudeTool, extract_json


def run(state: AgentState) -> dict:
    """Generate video script."""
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

    system = render_prompt(VIDEO_SCRIPT_SYSTEM, variables)
    user = render_prompt(VIDEO_SCRIPT_USER, variables)

    response = claude.generate(
        system_prompt=system,
        user_prompt=user,
        model="claude-sonnet-4-20250514",
        max_tokens=1024,
    )

    script = extract_json(response.content)

    # Format as "slides" for consistent storage
    return {
        "generated_slides": [script],  # Wrap in array
        "status": "saving",
    }
