from datetime import datetime
from src.db import prisma
from ..state import AgentState


async def run(state: AgentState) -> dict:
    """
    Saves the generated content to database.
    Input: generated_slides, content_plan
    Output: post_id
    """
    try:
        content_plan = state["content_plan"]
        slides = state["generated_slides"]

        # Create the Post
        post = await prisma.post.create(
            data={
                "type": state["post_type"].value,
                "topicId": state["topic_id"],
                "title": content_plan.get("title", state["topic_name"]),
                "description": content_plan.get("hook", ""),
                "content": {
                    "slides": slides,
                    "metadata": {
                        "style": state["style"],
                        "difficulty": state["difficulty"],
                        "generated_at": datetime.utcnow().isoformat(),
                    },
                },
                "mediaUrls": state.get("media_urls", []),
                "isPublished": True,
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

        return {
            "post_id": post.id,
            "status": "completed",
        }

    except Exception as e:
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
