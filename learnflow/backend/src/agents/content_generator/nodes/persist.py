import logging
from datetime import datetime
from prisma import Json
from src.db import prisma
from ..state import AgentState

logger = logging.getLogger(__name__)


async def run(state: AgentState) -> dict:
    """
    Saves the generated content to database.
    Input: generated_slides, content_plan
    Output: post_id
    """
    try:
        content_plan = state["content_plan"]
        slides = state["generated_slides"]

        # Collect SEO metadata from content_plan or slides (video stores it in script)
        hashtags = content_plan.get("hashtags", [])
        caption = content_plan.get("caption", "")
        hook_type = content_plan.get("hook_type", "")

        if slides and isinstance(slides[0], dict):
            if not hashtags:
                hashtags = slides[0].get("hashtags", [])
            if not caption:
                caption = slides[0].get("caption", "")

        # Build metadata block
        metadata = {
            "style": state["style"],
            "difficulty": state["difficulty"],
            "generated_at": datetime.utcnow().isoformat(),
            "hook_type": hook_type,
            "hashtags": hashtags,
            "caption": caption,
        }

        # Include optional fields when present
        if state.get("tone"):
            metadata["tone"] = state["tone"]
        if state.get("target_audience"):
            metadata["target_audience"] = state["target_audience"]
        if state.get("keywords"):
            metadata["keywords"] = state["keywords"]
        if state.get("loop_type"):
            metadata["loop_type"] = state.get("loop_type")

        # Series metadata
        if state.get("series_name"):
            metadata["series_name"] = state["series_name"]
            if state.get("series_part") is not None:
                metadata["series_part"] = state["series_part"]

        # Create the Post
        post = await prisma.post.create(
            data={
                "type": state["post_type"].value,
                "topic": {"connect": {"id": state["topic_id"]}},
                "title": content_plan.get("title", state["topic_name"]),
                "description": caption or content_plan.get("hook", ""),
                "content": Json({
                    "slides": slides,
                    "metadata": metadata,
                }),
                "mediaUrls": state.get("media_urls", []),
                "isPublished": state.get("auto_publish", True),
            }
        )

        # Update the job
        await prisma.generationjob.update(
            where={"id": state["job_id"]},
            data={
                "status": "COMPLETED",
                "postId": post.id,
                "completedAt": datetime.utcnow(),
            },
        )

        logger.info(
            "Persisted post %s for job %s (published=%s)",
            post.id, state["job_id"], state.get("auto_publish", True),
        )

        return {
            "post_id": post.id,
            "status": "completed",
        }

    except Exception as e:
        logger.exception("Failed to persist job %s: %s", state["job_id"], e)
        # Mark job as failed
        await prisma.generationjob.update(
            where={"id": state["job_id"]},
            data={
                "status": "FAILED",
                "error": str(e),
                "completedAt": datetime.utcnow(),
            },
        )
        return {
            "status": "failed",
            "error": str(e),
        }
