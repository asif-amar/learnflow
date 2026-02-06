from langgraph.graph import StateGraph, END
from .state import AgentState, PostType
from .nodes import planner, text_generator, image_generator, video_generator, persist


def route_after_planner(state: AgentState) -> str:
    """Route based on post type."""
    if state["post_type"] == PostType.IMAGE_CAROUSEL:
        return "image_slides"
    elif state["post_type"] == PostType.VIDEO:
        return "video_generator"
    return "text_generator"


def create_graph() -> StateGraph:
    """
    Create the content generation graph.

    Flow:
      Planner → (route by type)
        TEXT_SLIDES:     text_generator → persist → END
        IMAGE_CAROUSEL:  image_slides → image_generator → persist → END
        VIDEO:           video_generator → persist → END
    """
    graph = StateGraph(AgentState)

    # Add nodes
    graph.add_node("planner", planner.run)
    graph.add_node("text_generator", text_generator.run)
    graph.add_node("image_slides", image_generator.generate_slides)
    graph.add_node("image_generator", image_generator.generate_images)
    graph.add_node("video_generator", video_generator.run)
    graph.add_node("persist", persist.run)

    # Define flow
    graph.set_entry_point("planner")

    # After planner: route based on post type
    graph.add_conditional_edges(
        "planner",
        route_after_planner,
        {
            "text_generator": "text_generator",
            "image_slides": "image_slides",
            "video_generator": "video_generator",
        },
    )

    graph.add_edge("text_generator", "persist")
    graph.add_edge("image_slides", "image_generator")
    graph.add_edge("image_generator", "persist")
    graph.add_edge("video_generator", "persist")
    graph.add_edge("persist", END)

    return graph.compile()


# Singleton instance
_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = create_graph()
    return _graph
