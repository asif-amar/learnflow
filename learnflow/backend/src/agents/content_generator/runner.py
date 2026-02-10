import asyncio
import logging
from datetime import datetime
from src.db import prisma
from .graph import get_graph
from .state import AgentState, PostType

logger = logging.getLogger(__name__)


async def run_generation(job_id: str) -> dict:
    """
    Run content generation for a job.

    Called by API endpoint. Returns result dict.
    """
    logger.info("[job:%s] Starting generation", job_id)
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

        logger.info(
            "[job:%s] Generating %s for topic '%s' (style=%s, difficulty=%s, tone=%s, hook=%s, audience=%s)",
            job_id, job.postType, job.topic.name, job.style, job.difficulty,
            job.tone, job.hookType, job.targetAudience,
        )

        # Build initial state — map all job fields to agent state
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
            # New fine-tuning params (None = let agent decide)
            "tone": job.tone,
            "hook_type": job.hookType,
            "target_audience": job.targetAudience,
            "video_duration": job.videoDuration,
            "loop_type": job.loopType,
            "keywords": job.keywords if job.keywords else None,
            "series_name": job.seriesName,
            "series_part": job.seriesPart,
            "auto_publish": job.autoPublish,
            # Pipeline state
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

        success = final_state["status"] == "completed"
        if success:
            logger.info("[job:%s] Completed → post %s", job_id, final_state.get("post_id"))
        else:
            logger.error("[job:%s] Pipeline ended with status: %s", job_id, final_state["status"])

        return {
            "success": success,
            "post_id": final_state.get("post_id"),
            "error": final_state.get("error"),
        }

    except Exception as e:
        logger.exception("[job:%s] Failed: %s", job_id, e)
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


async def run_generation_background(job_id: str) -> None:
    """Fire-and-forget wrapper for background task execution."""
    await run_generation(job_id)


def run_generation_sync(job_id: str) -> dict:
    """Sync wrapper for use in non-async contexts."""
    return asyncio.run(run_generation(job_id))
