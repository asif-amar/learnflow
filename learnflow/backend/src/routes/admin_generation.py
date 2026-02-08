from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

from ..db import prisma

router = APIRouter(prefix="/admin/generate", tags=["admin", "generation"])


class GenerateRequest(BaseModel):
    topic_id: str
    post_type: str = "TEXT_SLIDES"  # TEXT_SLIDES, IMAGE_CAROUSEL, VIDEO
    style: str = "fun"  # fun, professional, storytelling
    difficulty: str = "beginner"  # beginner, intermediate, advanced
    slide_count: int = 3
    instructions: Optional[str] = None


class GenerateResponse(BaseModel):
    job_id: str
    status: str
    message: str
    post_id: Optional[str] = None
    error: Optional[str] = None


@router.post("/", response_model=GenerateResponse)
async def create_generation(request: GenerateRequest):
    """Create and run a content generation job synchronously."""
    # Verify topic exists
    topic = await prisma.topic.find_unique(where={"id": request.topic_id})
    if not topic:
        raise HTTPException(404, f"Topic {request.topic_id} not found")

    # Create job record
    job = await prisma.generationjob.create(
        data={
            "topicId": request.topic_id,
            "postType": request.post_type,
            "style": request.style,
            "difficulty": request.difficulty,
            "slideCount": request.slide_count,
            "instructions": request.instructions,
            "status": "PENDING",
        }
    )

    # Run synchronously — wait for result
    from ..agents.content_generator.runner import run_generation

    result = await run_generation(job.id)

    # Reload job to get final status
    job = await prisma.generationjob.find_unique(
        where={"id": job.id}, include={"topic": True}
    )

    return GenerateResponse(
        job_id=job.id,
        status=job.status,
        message=f"Generation {'completed' if result.get('success') else 'failed'} for topic: {topic.name}",
        post_id=result.get("post_id"),
        error=result.get("error"),
    )


@router.get("/{job_id}")
async def get_job_status(job_id: str):
    """Get status of a generation job."""
    job = await prisma.generationjob.find_unique(
        where={"id": job_id}, include={"topic": True}
    )

    if not job:
        raise HTTPException(404, "Job not found")

    return {
        "id": job.id,
        "topic": job.topic.name,
        "post_type": job.postType,
        "status": job.status,
        "post_id": job.postId,
        "error": job.error,
        "created_at": job.createdAt,
        "started_at": job.startedAt,
        "completed_at": job.completedAt,
    }


@router.get("/")
async def list_jobs(limit: int = 20, status: Optional[str] = None):
    """List generation jobs."""
    where = {}
    if status:
        where["status"] = status

    jobs = await prisma.generationjob.find_many(
        where=where,
        order={"createdAt": "desc"},
        take=limit,
        include={"topic": True},
    )

    return {
        "jobs": [
            {
                "id": j.id,
                "topic": j.topic.name,
                "post_type": j.postType,
                "status": j.status,
                "post_id": j.postId,
                "error": j.error,
                "created_at": j.createdAt,
            }
            for j in jobs
        ]
    }
