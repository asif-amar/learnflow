from fastapi import APIRouter, HTTPException, Query, Body
from ..db import prisma
from pydantic import BaseModel
from typing import List, Optional, Any
from prisma.enums import PostType, ReactionType

router = APIRouter(prefix="/posts", tags=["posts"])

# --- Models ---

class PostCreate(BaseModel):
    title: str
    description: str
    type: PostType
    topicId: str
    content: dict
    mediaUrls: List[str] = []
    isPublished: bool = False

class ViewRequest(BaseModel):
    deviceId: str
    dwellTimeMs: int
    completed: bool
    replays: int = 0
    expandedDescription: bool = False
    swipeSpeed: Optional[str] = None # 'slow' | 'normal' | 'fast'

class ReactRequest(BaseModel):
    deviceId: str
    type: Optional[ReactionType] # If null, remove reaction

class SaveRequest(BaseModel):
    deviceId: str

# --- Endpoints ---

@router.get("/")
async def list_posts(topicId: Optional[str] = None, limit: int = 20, offset: int = 0):
    """List posts (Admin/Simple view)"""
    where_clause = {}
    if topicId:
        where_clause["topicId"] = topicId
    
    return await prisma.post.find_many(
        where=where_clause,
        take=limit,
        skip=offset,
        include={"topic": True},
        order={"createdAt": "desc"}
    )

@router.get("/{id}")
async def get_post(id: str, deviceId: Optional[str] = None):
    """Get a post by ID with user status"""
    post = await prisma.post.find_unique(
        where={"id": id},
        include={
            "topic": True,
            "reactions": True, # We might want to aggregate this count instead of fetching all
            #"saves": True # Same, ideally count
        }
    )
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Process return data
    # 1. Reaction Counts
    reaction_counts = {
        "INSIGHTFUL": 0,
        "MIND_BLOWN": 0,
        "WANT_MORE": 0,
        "THINK": 0
    }
    user_reaction = None
    
    if post.reactions:
        for r in post.reactions:
            r_type = str(r.type)
            if r_type in reaction_counts:
                reaction_counts[r_type] += 1
            if deviceId and r.deviceId == deviceId:
                user_reaction = r.type

    # 2. Key stats
    # Ideally use count queries for scalable apps, but for MVP fetching minimal relations is okay
    # We didn't include saves relation above to save bandwidth, let's check strict save status if deviceId present
    is_saved = False
    if deviceId:
        saved_entry = await prisma.savedpost.find_unique(
            where={
                "postId_deviceId": {
                    "postId": id,
                    "deviceId": deviceId
                }
            }
        )
        is_saved = bool(saved_entry)

    # Return enhanced object
    # We construct a dict response as we are extending the Pydantic model implicitly
    result = post.model_dump()
    result["reactionCounts"] = reaction_counts
    result["userReaction"] = user_reaction
    result["isSaved"] = is_saved
    
    return result

@router.post("/")
async def create_post(post: PostCreate):
    """Create a new post"""
    return await prisma.post.create(
        data={
            "title": post.title,
            "description": post.description,
            "type": post.type,
            "topicId": post.topicId,
            "content": post.content,
            "mediaUrls": post.mediaUrls,
            "isPublished": post.isPublished,
        }
    )

@router.post("/{id}/view")
async def track_view(id: str, view: ViewRequest):
    """Track a view event"""
    # Verify post exists
    post = await prisma.post.find_unique(where={"id": id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    await prisma.postview.create(
        data={
            "postId": id,
            "deviceId": view.deviceId,
            "dwellTimeMs": view.dwellTimeMs,
            "completed": view.completed,
            "replays": view.replays,
            "expandedDescription": view.expandedDescription,
            "swipeSpeed": view.swipeSpeed
        }
    )
    return {"status": "recorded"}

@router.post("/{id}/react")
async def toggle_reaction(id: str, req: ReactRequest):
    """Toggle a reaction (creates, updates, or deletes)"""
    post = await prisma.post.find_unique(where={"id": id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    # Check existing
    existing = await prisma.reaction.find_unique(
        where={
            "postId_deviceId": {
                "postId": id,
                "deviceId": req.deviceId
            }
        }
    )

    if req.type is None:
        # Remove reaction if exists
        if existing:
            await prisma.reaction.delete(where={"id": existing.id})
    else:
        # Upsert
        if existing:
            if existing.type != req.type:
                await prisma.reaction.update(
                    where={"id": existing.id},
                    data={"type": req.type}
                )
        else:
            await prisma.reaction.create(
                data={
                    "postId": id,
                    "deviceId": req.deviceId,
                    "type": req.type
                }
            )
            
    # Calculate new counts to return
    # This is a bit heavy, in production optimize this
    all_reactions = await prisma.reaction.find_many(where={"postId": id})
    counts = {
        "INSIGHTFUL": 0,
        "MIND_BLOWN": 0,
        "WANT_MORE": 0,
        "THINK": 0
    }
    for r in all_reactions:
        # Prisma Python enums are comparable to strings directly
        r_type = str(r.type)
        if r_type in counts:
            counts[r_type] += 1
            
    return {"counts": counts}

@router.post("/{id}/save")
async def toggle_save(id: str, req: SaveRequest):
    """Toggle save status"""
    post = await prisma.post.find_unique(where={"id": id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    existing = await prisma.savedpost.find_unique(
        where={
            "postId_deviceId": {
                "postId": id,
                "deviceId": req.deviceId
            }
        }
    )

    if existing:
        await prisma.savedpost.delete(where={"id": existing.id})
        return {"saved": False}
    else:
        await prisma.savedpost.create(
            data={
                "postId": id,
                "deviceId": req.deviceId
            }
        )
        return {"saved": True}

@router.delete("/{id}")
async def delete_post(id: str):
    """Delete a post"""
    # Delete related records first if cascade not set in DB
    # Prisma usually handles cascade if defined in schema, but let's be safe
    # Schema shows relations.
    # We might need to delete Reactions, PostViews, SavedPosts first.
    # However, usually schemas have onDelete: Cascade.
    # Let's try direct delete. If it fails, we handle.
    try:
        await prisma.reaction.delete_many(where={"postId": id})
        await prisma.postview.delete_many(where={"postId": id})
        await prisma.savedpost.delete_many(where={"postId": id})
        
        await prisma.post.delete(where={"id": id})
        return {"status": "deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
