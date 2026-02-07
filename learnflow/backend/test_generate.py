"""
Quick test: run the TEXT_SLIDES pipeline end-to-end.

Usage:
    python test_generate.py                    # defaults: Programming topic, TEXT_SLIDES
    python test_generate.py --type VIDEO       # test video script generation
    python test_generate.py --topic Mathematics --type TEXT_SLIDES --style fun
"""

import argparse
import asyncio
import json
import logging
import sys
import time

from dotenv import load_dotenv

load_dotenv()

from prisma import Prisma

# Wire up the agents package
sys.path.insert(0, ".")
from src.agents.content_generator.graph import get_graph
from src.agents.content_generator.state import AgentState, PostType

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(name)s %(levelname)s  %(message)s",
    datefmt="%H:%M:%S",
)


async def main(
    topic_name: str = "Programming",
    post_type: str = "TEXT_SLIDES",
    style: str = "fun",
    difficulty: str = "beginner",
    slide_count: int = 5,
):
    db = Prisma()
    await db.connect()

    # 1. Find the topic
    topic = await db.topic.find_first(where={"name": topic_name})
    if not topic:
        print(f"Topic '{topic_name}' not found. Available:")
        all_topics = await db.topic.find_many()
        for t in all_topics:
            print(f"  - {t.name} ({t.category})")
        await db.disconnect()
        return

    # 2. Create a generation job
    job = await db.generationjob.create(
        data={
            "topicId": topic.id,
            "postType": post_type,
            "style": style,
            "difficulty": difficulty,
            "slideCount": slide_count,
            "instructions": "",
            "status": "RUNNING",
        }
    )
    print(f"\n{'='*60}")
    print(f"Job created: {job.id}")
    print(f"Topic: {topic.name} ({topic.category})")
    print(f"Type: {post_type} | Style: {style} | Difficulty: {difficulty}")
    print(f"{'='*60}\n")

    # 3. Build state and run the graph
    initial_state: AgentState = {
        "job_id": job.id,
        "topic_id": topic.id,
        "topic_name": topic.name,
        "topic_category": topic.category,
        "post_type": PostType(post_type),
        "style": style,
        "difficulty": difficulty,
        "slide_count": slide_count,
        "instructions": "",
        "content_plan": None,
        "generated_slides": None,
        "media_urls": [],
        "post_id": None,
        "status": "planning",
        "error": None,
    }

    graph = get_graph()
    t0 = time.time()

    try:
        final_state = await graph.ainvoke(initial_state)
    except Exception as e:
        logging.exception("Pipeline crashed")
        await db.generationjob.update(
            where={"id": job.id},
            data={"status": "FAILED", "error": str(e)},
        )
        await db.disconnect()
        return

    elapsed = time.time() - t0

    # 4. Print results
    print(f"\n{'='*60}")
    print(f"STATUS: {final_state['status']}  ({elapsed:.1f}s)")
    print(f"{'='*60}")

    if final_state.get("error"):
        print(f"\nERROR: {final_state['error']}")
    else:
        plan = final_state.get("content_plan", {})
        print(f"\nTitle: {plan.get('title')}")
        print(f"Hook:  {plan.get('hook')}")

        slides = final_state.get("generated_slides", [])
        print(f"\n--- {len(slides)} slides ---")
        print(json.dumps(slides, indent=2, ensure_ascii=False))

        if final_state.get("post_id"):
            print(f"\nSaved as Post: {final_state['post_id']}")

    await db.disconnect()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Test LearnFlow content generation")
    parser.add_argument("--topic", default="Programming", help="Topic name")
    parser.add_argument("--type", default="TEXT_SLIDES", choices=["TEXT_SLIDES", "IMAGE_CAROUSEL", "VIDEO"])
    parser.add_argument("--style", default="fun", choices=["fun", "professional", "storytelling"])
    parser.add_argument("--difficulty", default="beginner", choices=["beginner", "intermediate", "advanced"])
    parser.add_argument("--slides", type=int, default=5, help="Number of slides")
    args = parser.parse_args()

    asyncio.run(main(
        topic_name=args.topic,
        post_type=args.type,
        style=args.style,
        difficulty=args.difficulty,
        slide_count=args.slides,
    ))
