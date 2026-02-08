from langgraph.graph import StateGraph, END
from .state import AgentState, PostType
from .nodes import planner, text_generator, image_generator, video_generator, persist


def route_entry(state: AgentState) -> str:
    """TEXT_SLIDES goes direct (single LLM call). Others need planner first."""
    if state["post_type"] == PostType.TEXT_SLIDES:
        return "text_generator"
    return "planner"


def route_after_planner(state: AgentState) -> str:
    """Route planner output to the appropriate generator."""
    if state["post_type"] == PostType.IMAGE_CAROUSEL:
        return "image_slides"
    return "video_script"


def create_graph() -> StateGraph:
    """
    Create the content generation graph.

    Flow:
      TEXT_SLIDES:     text_generator → persist → END
      IMAGE_CAROUSEL:  planner → image_slides → image_generator → persist → END
      VIDEO:           planner → video_script → video_generate → persist → END
    """
    graph = StateGraph(AgentState)

    # Add nodes
    graph.add_node("router", lambda state: {})  # no-op entry for routing
    graph.add_node("planner", planner.run)
    graph.add_node("text_generator", text_generator.run)
    graph.add_node("image_slides", image_generator.generate_slides)
    graph.add_node("image_generator", image_generator.generate_images)
    graph.add_node("video_script", video_generator.generate_script)
    graph.add_node("video_generate", video_generator.generate_video)
    graph.add_node("persist", persist.run)

    # Entry: route by post type
    graph.set_entry_point("router")
    graph.add_conditional_edges(
        "router",
        route_entry,
        {
            "text_generator": "text_generator",
            "planner": "planner",
        },
    )

    # After planner: IMAGE_CAROUSEL or VIDEO
    graph.add_conditional_edges(
        "planner",
        route_after_planner,
        {
            "image_slides": "image_slides",
            "video_script": "video_script",
        },
    )

    # All paths converge to persist
    graph.add_edge("text_generator", "persist")
    graph.add_edge("image_slides", "image_generator")
    graph.add_edge("image_generator", "persist")
    graph.add_edge("video_script", "video_generate")
    graph.add_edge("video_generate", "persist")
    graph.add_edge("persist", END)

    return graph.compile()


# Singleton instance
_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = create_graph()
    return _graph
