from fastapi import APIRouter, Query
from ..db import prisma
from typing import List, Optional
import json
import base64
from datetime import datetime, timedelta

router = APIRouter(prefix="/feed", tags=["feed"])

def encode_cursor(cursors: dict) -> str:
    json_str = json.dumps(cursors)
    return base64.b64encode(json_str.encode()).decode()

def decode_cursor(cursor: str) -> dict:
    try:
        json_str = base64.b64decode(cursor).decode()
        return json.loads(json_str)
    except:
        return {}

@router.get("/")
async def get_feed(
    topics: str = Query("", description="Comma-separated topic slugs"),
    cursor: Optional[str] = None,
    limit: int = 10,
    deviceId: Optional[str] = None
):
    """
    Get mixed feed:
    - 70% Requested Topics (Focus)
    - 20% Trending (Popular)
    - 10% Random (Discovery)
    """
    
    # Parse cursor
    cursors = decode_cursor(cursor) if cursor else {}
    cursor_focus = cursors.get("f")
    cursor_trend = cursors.get("t")
    offset_random = cursors.get("r", 0)
    
    # Calculate counts
    count_focus = max(1, int(limit * 0.7))
    count_trend = max(1, int(limit * 0.2))
    count_random = limit - count_focus - count_trend
    
    # If no topics requested, shift focus to trending
    topic_slugs = [t.strip() for t in topics.split(",") if t.strip()]
    if not topic_slugs:
        count_trend += count_focus
        count_focus = 0

    # 1. Fetch Viewed IDs for exclusion
    excluded_ids = []
    if deviceId:
        # Fetch last 1000 views to exclude
        views = await prisma.postview.find_many(
            where={"deviceId": deviceId},
            take=1000,
            order={"createdAt": "desc"}
        )
        excluded_ids = [v.postId for v in views]

    # 2. Focus Stream
    focus_posts = []
    next_cursor_focus = None
    if count_focus > 0 and topic_slugs:
        # Get topic IDs
        db_topics = await prisma.topic.find_many(
            where={"slug": {"in": topic_slugs}}
        )
        topic_ids = [t.id for t in db_topics]
        
        args = {
            "where": {
                "topicId": {"in": topic_ids},
                "isPublished": True,
                "id": {"not_in": excluded_ids}
            },
            "take": count_focus,
            "include": {"topic": True},
            "order": {"createdAt": "desc"}
        }
        if cursor_focus:
            args["cursor"] = {"id": cursor_focus}
            args["skip"] = 1 # Skip cursor itself
            
        focus_posts = await prisma.post.find_many(**args)
        if focus_posts:
            next_cursor_focus = focus_posts[-1].id

    # 3. Trending Stream
    # Simple logic: Most views/reactions? Prisma doesn't sort by relation count easily.
    # Fallback: Sort by createdAt but filter for different topics?
    # Or just generic "latest" from other topics
    trend_posts = []
    next_cursor_trend = None
    if count_trend > 0:
        args = {
            "where": {
                 "isPublished": True,
                 "id": {
                     "not_in": excluded_ids + [p.id for p in focus_posts]
                 }
                 # Ideally exclude requested topics too to force diversity
            },
            "take": count_trend,
            "include": {"topic": True},
            "order": {"createdAt": "desc"} # Todo: Implement real trending score
        }
        if cursor_trend:
            args["cursor"] = {"id": cursor_trend}
            args["skip"] = 1
            
        trend_posts = await prisma.post.find_many(**args)
        if trend_posts:
            next_cursor_trend = trend_posts[-1].id

    # 4. Random/Discovery Stream
    # Using offset for pseudo-random walk
    random_posts = []
    if count_random > 0:
        # Exclude what we already picked
        current_ids = excluded_ids + [p.id for p in focus_posts] + [p.id for p in trend_posts]
        random_posts = await prisma.post.find_many(
            where={
                "isPublished": True,
                "id": {"not_in": current_ids}
            },
            take=count_random,
            skip=offset_random,
            include={"topic": True},
            order={"createdAt": "desc"} # Pseudo random: just scrolling back
        )
        # Random cursor is just offset
        next_offset_random = offset_random + count_random

    # Combine
    all_posts = focus_posts + trend_posts + random_posts
    
    # Shuffle for the user? Or keep ordered?
    # "Mix" usually implies interleaved. For now simple concat or shuffle.
    # We will shuffle to make it feel natural
    import random
    random.shuffle(all_posts)

    # Determine Global 'hasMore' and 'nextCursor'
    has_more = (
        (len(focus_posts) == count_focus if count_focus > 0 else False) or
        (len(trend_posts) == count_trend if count_trend > 0 else False) or
        (len(random_posts) == count_random if count_random > 0 else False)
    )
    
    next_cursor_str = None
    if has_more:
        next_cursors = {}
        if next_cursor_focus: next_cursors["f"] = next_cursor_focus
        if next_cursor_trend: next_cursors["t"] = next_cursor_trend
        if count_random > 0: next_cursors["r"] = next_offset_random
        next_cursor_str = encode_cursor(next_cursors)

    # Enhance posts with "isSaved" etc if deviceId present
    # Doing a batch query for saved status would be better, doing loop for now (N=10 is small)
    enhanced_posts = []
    
    # Batch check saved
    saved_map = set()
    reaction_map = {} # postId -> type
    
    if deviceId and all_posts:
        p_ids = [p.id for p in all_posts]
        saved_entries = await prisma.savedpost.find_many(
            where={
                "deviceId": deviceId,
                "postId": {"in": p_ids}
            }
        )
        saved_map = {s.postId for s in saved_entries}
        
        reactions = await prisma.reaction.find_many(
            where={
                "deviceId": deviceId,
                "postId": {"in": p_ids}
            }
        )
        reaction_map = {r.postId: r.type for r in reactions}

    for p in all_posts:
        p_dict = p.model_dump()
        p_dict["isSaved"] = p.id in saved_map
        p_dict["userReaction"] = reaction_map.get(p.id)
        # reactionCounts could be fetched but expensive for lists. 
        # Optional: Add `reactionCounts` to Post model in schema and keep updated via triggers/logic
        # Or just return empty/basic for feed
        p_dict["reactionCounts"] = {} 
        enhanced_posts.append(p_dict)

    return {
        "posts": enhanced_posts,
        "nextCursor": next_cursor_str,
        "hasMore": has_more
    }
