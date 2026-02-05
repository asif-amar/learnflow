from fastapi import APIRouter
from ..db import prisma

router = APIRouter(prefix="/admin", tags=["admin"])

@router.get("/stats")
async def get_stats():
    # Count distinct users (deviceIds) from PostView
    # Using raw query for distinct count
    users_count = 0
    try:
        # Note: Table names are quoted to preserve case if Prisma created them that way
        res = await prisma.query_raw('SELECT COUNT(DISTINCT "deviceId") as count FROM "PostView"')
        if res:
            users_count = res[0]['count']
    except Exception as e:
        print(f"Stats error: {e}")
        
    posts_count = await prisma.post.count()
    unique_categories = await prisma.topic.group_by(by=['category'])
    categories_count = len(unique_categories)
    topics_count = await prisma.topic.count()
    
    return {
        "usersCount": users_count,
        "postsCount": posts_count,
        "categoriesCount": categories_count,
        "topicsCount": topics_count
    }
