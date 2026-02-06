import asyncio
from datetime import datetime
from src.db import prisma
from .graph import get_graph
from .state import AgentState, PostType


async def run_generation(job_id: str) -> dict:
    """
    Run content generation for a job.

    Called by API endpoint. Returns result dict.
    """
    try:
        # Load job
        job = await prisma.generationjob.find_unique(
            where={"id": job_id}, include={"topic": True}
        )

        if not job:
            raise ValueError(f"Job {job_id} not found")

        # Update job to running
        await prisma.generationjob.update(
            where={"id": job_id},
            data={"status": "RUNNING", "startedAt": datetime.utcnow()},
        )

        # Build initial state
        initial_state: AgentState = {
            "job_id": job_id,
            "topic_id": job.topicId,
            "topic_name": job.topic.name,
            "topic_category": job.topic.category,
            "post_type": PostType(job.postType),
            "style": job.style,
            "difficulty": job.difficulty,
            "slide_count": job.slideCount,
            "instructions": job.instructions or "",
            "content_plan": None,
            "generated_slides": None,
            "media_urls": [],
            "post_id": None,
            "status": "planning",
            "error": None,
        }

        # Run the graph
        graph = get_graph()
        final_state = await graph.ainvoke(initial_state)

        return {
            "success": final_state["status"] == "completed",
            "post_id": final_state.get("post_id"),
            "error": final_state.get("error"),
        }

    except Exception as e:
        # Mark job as failed
        await prisma.generationjob.update(
            where={"id": job_id},
            data={
                "status": "FAILED",
                "error": str(e),
                "completedAt": datetime.utcnow(),
            },
        )
        return {
            "success": False,
            "error": str(e),
        }


def run_generation_sync(job_id: str) -> dict:
    """Sync wrapper for use in non-async contexts."""
    return asyncio.run(run_generation(job_id))
