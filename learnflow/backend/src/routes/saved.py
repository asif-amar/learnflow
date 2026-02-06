from fastapi import APIRouter

from ..db import prisma

router = APIRouter(prefix="/saved", tags=["saved"])


@router.get("/")
async def list_saved_posts(deviceId: str):
    """Get saved posts grouped by topic."""
    saved = await prisma.savedpost.find_many(
        where={"deviceId": deviceId},
        include={"post": {"include": {"topic": True}}},
        order={"createdAt": "desc"},
    )

    grouped: dict[str, list] = {}
    for item in saved:
        post = item.post
        topic_name = post.topic.name

        if topic_name not in grouped:
            grouped[topic_name] = []

        post_data = post.model_dump()
        post_data["isSaved"] = True
        grouped[topic_name].append(post_data)

    return grouped
