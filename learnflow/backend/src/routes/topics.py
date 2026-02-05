from fastapi import APIRouter, HTTPException
from ..db import prisma
from pydantic import BaseModel

router = APIRouter(prefix="/topics", tags=["topics"])

class TopicCreate(BaseModel):
    name: str
    slug: str
    icon: str
    category: str

@router.get("/")
async def list_topics():
    """List all topics grouped by category"""
    topics = await prisma.topic.find_many()
    
    # Group by category
    grouped = {}
    for topic in topics:
        if topic.category not in grouped:
            grouped[topic.category] = []
        grouped[topic.category].append(topic)
    
    return [
        {"category": cat, "topics": t_list}
        for cat, t_list in grouped.items()
    ]

@router.get("/{slug}")
async def get_topic(slug: str):
    """Get a topic by slug"""
    topic = await prisma.topic.find_unique(where={"slug": slug})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    return topic

@router.post("/")
async def create_topic(topic: TopicCreate):
    """Create a new topic"""
    return await prisma.topic.create(
        data={
            "name": topic.name,
            "slug": topic.slug,
            "icon": topic.icon,
            "category": topic.category,
        }
    )

@router.delete("/{slug}")
async def delete_topic(slug: str):
    """Delete a topic"""
    # Delete related posts?
    # For now, just try deleting topic. If posts exist, it might fail if foreign key constraint.
    # We won't implement recursive delete for safety unless asked.
    try:
        await prisma.topic.delete(where={"slug": slug})
        return {"status": "deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Could not delete topic. It might have associated posts.")
