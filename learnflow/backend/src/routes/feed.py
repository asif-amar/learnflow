import json
import base64
import random
from typing import Optional

from fastapi import APIRouter, Query

from ..db import prisma

router = APIRouter(prefix="/feed", tags=["feed"])


def encode_cursor(cursors: dict) -> str:
    json_str = json.dumps(cursors)
    return base64.b64encode(json_str.encode()).decode()


def decode_cursor(cursor: str) -> dict:
    try:
        json_str = base64.b64decode(cursor).decode()
        return json.loads(json_str)
    except Exception:
        return {}


@router.get("/")
async def get_feed(
    topics: str = Query("", description="Comma-separated topic slugs"),
    cursor: Optional[str] = None,
    limit: int = 10,
    deviceId: Optional[str] = None,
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

    # Calculate counts per stream
    count_focus = max(1, int(limit * 0.7))
    count_trend = max(1, int(limit * 0.2))
    count_random = limit - count_focus - count_trend

    # If no topics requested, shift focus allocation to trending
    topic_slugs = [t.strip() for t in topics.split(",") if t.strip()]
    if not topic_slugs:
        count_trend += count_focus
        count_focus = 0

    # Fetch viewed IDs for exclusion
    excluded_ids = []
    if deviceId:
        views = await prisma.postview.find_many(
            where={"deviceId": deviceId},
            take=1000,
            order={"createdAt": "desc"},
        )
        excluded_ids = [v.postId for v in views]

    # --- Focus Stream ---
    focus_posts = []
    next_cursor_focus = None
    if count_focus > 0 and topic_slugs:
        db_topics = await prisma.topic.find_many(
            where={"slug": {"in": topic_slugs}}
        )
        topic_ids = [t.id for t in db_topics]

        args = {
            "where": {
                "topicId": {"in": topic_ids},
                "isPublished": True,
                "id": {"not_in": excluded_ids},
            },
            "take": count_focus,
            "include": {"topic": True},
            "order": {"createdAt": "desc"},
        }
        if cursor_focus:
            args["cursor"] = {"id": cursor_focus}
            args["skip"] = 1

        focus_posts = await prisma.post.find_many(**args)
        if focus_posts:
            next_cursor_focus = focus_posts[-1].id

    # --- Trending Stream ---
    trend_posts = []
    next_cursor_trend = None
    if count_trend > 0:
        args = {
            "where": {
                "isPublished": True,
                "id": {"not_in": excluded_ids + [p.id for p in focus_posts]},
            },
            "take": count_trend,
            "include": {"topic": True},
            "order": {"createdAt": "desc"},
        }
        if cursor_trend:
            args["cursor"] = {"id": cursor_trend}
            args["skip"] = 1

        trend_posts = await prisma.post.find_many(**args)
        if trend_posts:
            next_cursor_trend = trend_posts[-1].id

    # --- Random/Discovery Stream ---
    random_posts = []
    next_offset_random = offset_random
    if count_random > 0:
        current_ids = excluded_ids + [p.id for p in focus_posts] + [p.id for p in trend_posts]
        random_posts = await prisma.post.find_many(
            where={"isPublished": True, "id": {"not_in": current_ids}},
            take=count_random,
            skip=offset_random,
            include={"topic": True},
            order={"createdAt": "desc"},
        )
        next_offset_random = offset_random + count_random

    # Combine and shuffle for a natural feel
    all_posts = focus_posts + trend_posts + random_posts
    random.shuffle(all_posts)

    # Determine pagination
    has_more = (
        (count_focus > 0 and len(focus_posts) == count_focus)
        or (count_trend > 0 and len(trend_posts) == count_trend)
        or (count_random > 0 and len(random_posts) == count_random)
    )

    next_cursor_str = None
    if has_more:
        next_cursors = {}
        if next_cursor_focus:
            next_cursors["f"] = next_cursor_focus
        if next_cursor_trend:
            next_cursors["t"] = next_cursor_trend
        if count_random > 0:
            next_cursors["r"] = next_offset_random
        next_cursor_str = encode_cursor(next_cursors)

    # Enhance posts with user-specific data (saved status, reactions)
    saved_map: set[str] = set()
    reaction_map: dict[str, str] = {}

    if deviceId and all_posts:
        p_ids = [p.id for p in all_posts]
        saved_entries = await prisma.savedpost.find_many(
            where={"deviceId": deviceId, "postId": {"in": p_ids}}
        )
        saved_map = {s.postId for s in saved_entries}

        reactions = await prisma.reaction.find_many(
            where={"deviceId": deviceId, "postId": {"in": p_ids}}
        )
        reaction_map = {r.postId: r.type for r in reactions}

    enhanced_posts = []
    for p in all_posts:
        p_dict = p.model_dump()
        p_dict["isSaved"] = p.id in saved_map
        p_dict["userReaction"] = reaction_map.get(p.id)
        p_dict["reactionCounts"] = {}
        enhanced_posts.append(p_dict)

    return {
        "posts": enhanced_posts,
        "nextCursor": next_cursor_str,
        "hasMore": has_more,
    }
