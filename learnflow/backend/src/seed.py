import asyncio
from prisma import Prisma, Json
from prisma.models import Topic, Post, PostView, Reaction, SavedPost
from prisma.enums import PostType

async def main() -> None:
    prisma = Prisma()
    await prisma.connect()

    print("Seeding database...")

    # Create Topics
    topics_data = [
        {"name": "Mathematics", "slug": "mathematics", "icon": "📐", "category": "Academic"},
        {"name": "Physics", "slug": "physics", "icon": "⚛️", "category": "Academic"},
        {"name": "History", "slug": "history", "icon": "📜", "category": "Humanities"},
        {"name": "Cooking", "slug": "cooking", "icon": "🍳", "category": "Lifestyle"},
        {"name": "Programming", "slug": "programming", "icon": "💻", "category": "Tech"},
    ]

    topics = []
    for t in topics_data:
        topic = await prisma.topic.upsert(
            where={"slug": t["slug"]},
            data={
                "create": t,
                "update": t,
            }
        )
        topics.append(topic)
        print(f"Created/Updated topic: {topic.name}")

    # Create Mock Posts
    # topic[0] -> Mathematics
    # topic[3] -> Cooking
    
    # Create Mock Posts
    # topic[0] -> Mathematics
    # topic[3] -> Cooking
    
    posts_data = []

    # Manual posts with connect
    posts_data.append({
        "title": "Calculus Made Easy",
        "description": "Understanding limits in 60 seconds",
        "type": PostType.VIDEO,
        "topicId": topics[0].id,
        "content": Json({"url": "https://example.com/video1.mp4", "duration": 60}),
        "mediaUrls": ["https://example.com/video1.mp4"],
        "isPublished": True,
    })

    posts_data.append({
        "title": "Perfect Pasta",
        "description": "How to make fresh pasta at home",
        "type": PostType.IMAGE_CAROUSEL,
        "topicId": topics[3].id,
        "content": Json({"images": ["img1.jpg", "img2.jpg", "img3.jpg"]}),
        "mediaUrls": ["img1.jpg", "img2.jpg", "img3.jpg"],
        "isPublished": True,
    })

    # Generate more dummy posts
    for i in range(18):
        t_id = topics[i % len(topics)].id
        posts_data.append({
            "title": f"Lesson {i+1}",
            "description": f"Learn something new about {topics[i % len(topics)].name}",
            "type": PostType.TEXT_SLIDES if i % 3 == 0 else PostType.VIDEO,
            "topicId": t_id,
            "content": Json({"text": "Slide content here..."}),
            "mediaUrls": [],
            "isPublished": True,
        })

    for p in posts_data:
        # p['content'] is a dict, which should be valid for Json
        try:
            await prisma.post.create(data=p)
            print(f"Created post: {p['title']}")
        except Exception as e:
            print(f"Failed to create post {p['title']}: {e}")

    await prisma.disconnect()
    print("Seeding completed.")

if __name__ == "__main__":
    asyncio.run(main())
