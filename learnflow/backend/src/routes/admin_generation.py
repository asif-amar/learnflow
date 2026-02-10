from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

from ..db import prisma

router = APIRouter(prefix="/admin/generate", tags=["admin", "generation"])


# ---------------------------------------------------------------------------
# Request / Response Models
# ---------------------------------------------------------------------------


class GenerateRequest(BaseModel):
    """Flexible content generation request aligned with TikTok 2026 best practices."""

    topic_id: str

    # Format
    post_type: str = "TEXT_SLIDES"  # TEXT_SLIDES, IMAGE_CAROUSEL, VIDEO

    # Content style
    style: str = "fun"  # fun, professional, storytelling
    difficulty: str = "beginner"  # beginner, intermediate, advanced
    tone: Optional[str] = None  # casual, academic, conversational, dramatic, witty — None = derive from style
    hook_type: Optional[str] = None  # problem_pain, benefit_promise, contradiction, visual_reveal, pattern_interrupt — None = LLM picks best
    target_audience: Optional[str] = None  # gen_z, millennials, professionals, students, educators — None = general

    # Structure
    slide_count: int = 0  # 0 = LLM decides optimal count (typically 3-8)
    video_duration: Optional[int] = None  # seconds — None = LLM decides (15-180)
    loop_type: Optional[str] = None  # story, visual, audio — None = LLM picks best for topic (VIDEO only)

    # SEO
    keywords: Optional[List[str]] = None  # Target keywords for search optimization

    # Series support — group posts into episodic series
    series_name: Optional[str] = None  # e.g. "Slang You'll Actually Use in Paris"
    series_part: Optional[int] = None  # Part number in the series

    # Publishing
    auto_publish: bool = True  # False = save as draft for review

    # Freeform instructions
    instructions: Optional[str] = None


class GenerateResponse(BaseModel):
    job_id: str
    status: str
    message: str
    post_id: Optional[str] = None
    error: Optional[str] = None


class BatchGenerateRequest(BaseModel):
    """Generate multiple posts in one call."""
    requests: List[GenerateRequest] = Field(..., min_length=1, max_length=10)


class BatchGenerateResponse(BaseModel):
    jobs: List[GenerateResponse]
    total: int
    succeeded: int
    failed: int


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post("/", response_model=GenerateResponse)
async def create_generation(request: GenerateRequest):
    """Create and run a content generation job synchronously."""
    topic = await prisma.topic.find_unique(where={"id": request.topic_id})
    if not topic:
        raise HTTPException(404, f"Topic {request.topic_id} not found")

    job = await _create_job(request)

    from ..agents.content_generator.runner import run_generation

    result = await run_generation(job.id)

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


@router.post("/async", response_model=GenerateResponse)
async def create_generation_async(
    request: GenerateRequest, background_tasks: BackgroundTasks
):
    """Create a generation job and run it in the background. Poll GET /{job_id} for status."""
    topic = await prisma.topic.find_unique(where={"id": request.topic_id})
    if not topic:
        raise HTTPException(404, f"Topic {request.topic_id} not found")

    job = await _create_job(request)

    from ..agents.content_generator.runner import run_generation_background

    background_tasks.add_task(run_generation_background, job.id)

    return GenerateResponse(
        job_id=job.id,
        status="PENDING",
        message=f"Generation queued for topic: {topic.name}. Poll GET /{job.id} for status.",
    )


@router.post("/batch", response_model=BatchGenerateResponse)
async def create_batch_generation(request: BatchGenerateRequest):
    """Generate multiple posts synchronously. Each runs independently — failures don't stop others."""
    from ..agents.content_generator.runner import run_generation

    results: List[GenerateResponse] = []
    succeeded = 0
    failed = 0

    for gen_req in request.requests:
        topic = await prisma.topic.find_unique(where={"id": gen_req.topic_id})
        if not topic:
            results.append(GenerateResponse(
                job_id="",
                status="FAILED",
                message=f"Topic {gen_req.topic_id} not found",
                error=f"Topic {gen_req.topic_id} not found",
            ))
            failed += 1
            continue

        job = await _create_job(gen_req)
        result = await run_generation(job.id)

        job = await prisma.generationjob.find_unique(
            where={"id": job.id}, include={"topic": True}
        )

        success = result.get("success", False)
        if success:
            succeeded += 1
        else:
            failed += 1

        results.append(GenerateResponse(
            job_id=job.id,
            status=job.status,
            message=f"Generation {'completed' if success else 'failed'} for topic: {topic.name}",
            post_id=result.get("post_id"),
            error=result.get("error"),
        ))

    return BatchGenerateResponse(
        jobs=results,
        total=len(request.requests),
        succeeded=succeeded,
        failed=failed,
    )


@router.post("/{job_id}/retry", response_model=GenerateResponse)
async def retry_generation(job_id: str):
    """Retry a failed generation job with the same parameters."""
    original = await prisma.generationjob.find_unique(
        where={"id": job_id}, include={"topic": True}
    )
    if not original:
        raise HTTPException(404, "Job not found")
    if original.status not in ("FAILED",):
        raise HTTPException(400, f"Can only retry FAILED jobs, this job is {original.status}")

    # Create a new job cloning the original parameters
    new_job = await prisma.generationjob.create(
        data={
            "topicId": original.topicId,
            "postType": original.postType,
            "style": original.style,
            "difficulty": original.difficulty,
            "tone": original.tone,
            "hookType": original.hookType,
            "targetAudience": original.targetAudience,
            "slideCount": original.slideCount,
            "videoDuration": original.videoDuration,
            "loopType": original.loopType,
            "keywords": original.keywords,
            "seriesName": original.seriesName,
            "seriesPart": original.seriesPart,
            "autoPublish": original.autoPublish,
            "instructions": original.instructions,
            "status": "PENDING",
        }
    )

    from ..agents.content_generator.runner import run_generation

    result = await run_generation(new_job.id)

    new_job = await prisma.generationjob.find_unique(
        where={"id": new_job.id}, include={"topic": True}
    )

    return GenerateResponse(
        job_id=new_job.id,
        status=new_job.status,
        message=f"Retry {'completed' if result.get('success') else 'failed'} for topic: {original.topic.name}",
        post_id=result.get("post_id"),
        error=result.get("error"),
    )


@router.get("/{job_id}")
async def get_job_status(job_id: str):
    """Get full details of a generation job."""
    job = await prisma.generationjob.find_unique(
        where={"id": job_id}, include={"topic": True}
    )
    if not job:
        raise HTTPException(404, "Job not found")

    return _serialize_job(job)


@router.get("/")
async def list_jobs(
    limit: int = 20,
    status: Optional[str] = None,
    post_type: Optional[str] = None,
    series_name: Optional[str] = None,
    topic_id: Optional[str] = None,
):
    """List generation jobs with flexible filters."""
    where = {}
    if status:
        where["status"] = status
    if post_type:
        where["postType"] = post_type
    if series_name:
        where["seriesName"] = series_name
    if topic_id:
        where["topicId"] = topic_id

    jobs = await prisma.generationjob.find_many(
        where=where,
        order={"createdAt": "desc"},
        take=limit,
        include={"topic": True},
    )

    return {
        "jobs": [_serialize_job(j) for j in jobs],
        "total": len(jobs),
    }


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


async def _create_job(request: GenerateRequest):
    """Create a GenerationJob from a request."""
    return await prisma.generationjob.create(
        data={
            "topicId": request.topic_id,
            "postType": request.post_type,
            "style": request.style,
            "difficulty": request.difficulty,
            "tone": request.tone,
            "hookType": request.hook_type,
            "targetAudience": request.target_audience,
            "slideCount": request.slide_count,
            "videoDuration": request.video_duration,
            "loopType": request.loop_type,
            "keywords": request.keywords or [],
            "seriesName": request.series_name,
            "seriesPart": request.series_part,
            "autoPublish": request.auto_publish,
            "instructions": request.instructions,
            "status": "PENDING",
        }
    )


def _serialize_job(job) -> dict:
    """Serialize a GenerationJob to a response dict."""
    return {
        "id": job.id,
        "topic": job.topic.name if job.topic else None,
        "topic_id": job.topicId,
        "post_type": job.postType,
        "status": job.status,
        # Content controls
        "style": job.style,
        "difficulty": job.difficulty,
        "tone": job.tone,
        "hook_type": job.hookType,
        "target_audience": job.targetAudience,
        # Structure
        "slide_count": job.slideCount,
        "video_duration": job.videoDuration,
        "loop_type": job.loopType,
        # SEO
        "keywords": job.keywords,
        # Series
        "series_name": job.seriesName,
        "series_part": job.seriesPart,
        # Publishing
        "auto_publish": job.autoPublish,
        "instructions": job.instructions,
        # Output
        "post_id": job.postId,
        "error": job.error,
        # Timing
        "created_at": job.createdAt,
        "started_at": job.startedAt,
        "completed_at": job.completedAt,
    }
