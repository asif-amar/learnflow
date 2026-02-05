from fastapi import APIRouter
from ..db import prisma
from typing import List, Optional

router = APIRouter(prefix="/saved", tags=["saved"])

@router.get("/")
async def list_saved_posts(deviceId: str):
    """Get saved posts grouped by topic"""
    saved = await prisma.savedpost.find_many(
        where={"deviceId": deviceId},
        include={
            "post": {
                "include": {"topic": True}
            }
        },
        order={"createdAt": "desc"}
    )
    
    # Transform to group by topic
    grouped = {}
    for item in saved:
        post = item.post
        topic_name = post.topic.name
        
        if topic_name not in grouped:
            grouped[topic_name] = []
            
        # Format post for feed
        post_data = post.model_dump()
        # Add basic stats/status placeholders if needed, 
        # though saved posts usually just need the content.
        # We can simulate the 'satus' as saved=true
        post_data["isSaved"] = True
        
        grouped[topic_name].append(post_data)
        
    return grouped
