# LearnFlow Agent - Implementation Plan (Revised)

## Philosophy: Get It Working, Then Make It Better

```
Phase 1: WORKING PIPELINE      → Can generate posts from admin console
Phase 2: ALL CONTENT TYPES     → Support images and video scripts  
Phase 3: PRODUCTION INFRA      → Queue, persistence, reliability
Phase 4: QUALITY LOOP          → Critic/revise for better content
Phase 5: SAFETY & VALIDATION   → Guards, moderation, review flow
Phase 6: OPERATIONS            → Supply buffer, metrics, versioning
```

---

## Phase Summary

| Phase | Goal | What You Get | Effort |
|-------|------|--------------|--------|
| **1** | Working Pipeline | Generate TEXT_SLIDES posts from admin | 1-2 days |
| **2** | All Content Types | Add IMAGE_CAROUSEL and VIDEO support | 1 day |
| **3** | Production Infra | Queue, idempotency, robust JSON | 1-2 days |
| **4** | Quality Loop | Critic → Revise cycle | 1 day |
| **5** | Safety & Validation | Content safety, review workflow | 1 day |
| **6** | Operations | Buffer, metrics, prompt versioning | 1-2 days |

**MVP = Phase 1-2** (2-3 days)
**Production Ready = Phase 1-5** (5-7 days)
**Full System = Phase 1-6** (7-9 days)

---

# PHASE 1: Working Pipeline (MVP Core)

## Goal
Create a working end-to-end pipeline that generates TEXT_SLIDES posts from admin console input.

**Input**: Topic + style + difficulty + instructions (from admin API)
**Output**: Published Post in database

### Pipeline (Naive Version)
```
Admin API → Planner → Text Generator → Assembler → Save to DB
```

---

### Prompt 1.1: Minimal Database Schema

```
Add minimal content generation models to LearnFlow Prisma schema.

This is the SIMPLEST schema to get started. We'll expand later.

Add to backend/prisma/schema.prisma:

1. Update Post model (if not exists, create it):
   model Post {
     id          String   @id @default(cuid())
     type        PostType
     topicId     String
     topic       Topic    @relation(fields: [topicId], references: [id])
     title       String
     description String
     content     Json     // Stores slides array
     mediaUrls   String[] // Empty for TEXT_SLIDES
     isPublished Boolean  @default(true)
     createdAt   DateTime @default(now())
     updatedAt   DateTime @updatedAt
     
     @@index([topicId])
     @@index([type])
   }

2. PostType enum (if not exists):
   enum PostType {
     VIDEO
     IMAGE_CAROUSEL
     TEXT_SLIDES
   }

3. Simple GenerationJob for tracking:
   model GenerationJob {
     id          String   @id @default(cuid())
     topicId     String
     topic       Topic    @relation(fields: [topicId], references: [id])
     postType    PostType
     status      String   @default("PENDING") // PENDING, RUNNING, COMPLETED, FAILED
     
     // Input
     style       String   @default("fun")
     difficulty  String   @default("beginner")
     slideCount  Int      @default(8)
     instructions String?
     
     // Output
     postId      String?  // Created post ID
     error       String?  // Error message if failed
     
     // Timing
     startedAt   DateTime?
     completedAt DateTime?
     createdAt   DateTime @default(now())
     
     @@index([status])
   }

That's it for now. No prompt templates table yet - we'll use code defaults.

Run: npx prisma db push
Create a seed script with 5-10 sample topics if not already done.
```

---

### Prompt 1.2: Project Structure + State

```
Create the agent project structure and state definition.

Create this folder structure:

backend/src/agents/
└── content_generator/
    ├── __init__.py
    ├── state.py          # Agent state
    ├── graph.py          # LangGraph pipeline
    ├── runner.py         # Entry point
    ├── nodes/
    │   ├── __init__.py
    │   ├── planner.py
    │   ├── text_generator.py
    │   └── persist.py
    ├── prompts/
    │   ├── __init__.py
    │   └── templates.py  # Hardcoded prompts (editable later)
    └── tools/
        ├── __init__.py
        └── claude_tool.py

1. Create state.py - Simple state for the pipeline:

```python
from typing import TypedDict, Optional, List, Any
from enum import Enum

class PostType(str, Enum):
    VIDEO = "VIDEO"
    IMAGE_CAROUSEL = "IMAGE_CAROUSEL"
    TEXT_SLIDES = "TEXT_SLIDES"

class AgentState(TypedDict):
    """State that flows through the pipeline."""
    
    # Input (from API)
    job_id: str
    topic_id: str
    topic_name: str
    topic_category: str
    post_type: PostType
    style: str              # "fun", "professional", "storytelling"
    difficulty: str         # "beginner", "intermediate", "advanced"
    slide_count: int
    instructions: str       # Additional instructions
    
    # Pipeline outputs
    content_plan: Optional[dict]      # From planner
    generated_slides: Optional[List[dict]]  # From text_generator
    
    # Final output
    post_id: Optional[str]
    
    # Status tracking
    status: str             # "planning", "generating", "saving", "completed", "failed"
    error: Optional[str]
```

Keep it simple - no metrics, no logs, no retries yet. Just the core flow.
```

---

### Prompt 1.3: Prompt Templates (Hardcoded)

```
Create hardcoded prompt templates for the pipeline.

Create prompts/templates.py:

```python
"""
Prompt templates for content generation.
Variables: {topic_name}, {topic_category}, {style}, {difficulty}, {slide_count}, {instructions}

These are hardcoded for MVP. We'll make them editable via DB later.
"""

# =============================================================================
# PLANNER
# =============================================================================

PLANNER_SYSTEM = """You are a content strategist for an educational TikTok-style app called LearnFlow.
Your job is to plan short, engaging educational content that teaches something valuable in under 60 seconds of reading.

You understand:
- Hook-based content (grab attention immediately)
- Micro-learning principles (one idea per slide)
- Making complex topics simple and fun
"""

PLANNER_USER = """Plan an educational post about {topic_name} (category: {topic_category}).

Target audience: {difficulty} level
Style: {style}
Number of slides: {slide_count}

Additional instructions: {instructions}

Create a content plan with:
1. An attention-grabbing hook for slide 1
2. Key points to cover (one per slide)
3. A memorable conclusion

Output ONLY valid JSON, no other text:
{{
  "title": "Catchy title for the post (max 60 chars)",
  "hook": "Opening line that creates curiosity",
  "key_points": [
    "First key insight to teach",
    "Second key insight",
    "Third key insight"
  ],
  "conclusion": "Memorable takeaway or question"
}}
"""

# =============================================================================
# TEXT SLIDES GENERATOR
# =============================================================================

TEXT_SLIDES_SYSTEM = """You are an expert educational content writer for short-form learning.
You write content that is:
- Concise but impactful (max 50 words per slide)
- Easy to understand quickly
- Includes surprising facts or new perspectives
- Uses conversational, friendly language

Your content should feel like learning from a smart friend, not a textbook.
"""

TEXT_SLIDES_USER = """Create {slide_count} educational slides about {topic_name}.

Style: {style}
Difficulty: {difficulty}

Follow this content plan:
{content_plan}

Additional instructions: {instructions}

For each slide create:
- headline: Catchy, max 8 words, creates curiosity
- body: Educational content, max 50 words, one key insight
- background_color: Dark hex color (choose from: #1a1a2e, #16213e, #0f3460, #1b4332, #3d0066, #4a1942)

Rules:
- Slide 1 must be a strong hook that makes people want to keep reading
- Each slide teaches ONE clear thing
- Use simple analogies for complex ideas
- Last slide should be memorable (question, call-to-action, or mind-blowing fact)
- No jargon unless you explain it

Output ONLY a valid JSON array, no other text:
[
  {{"headline": "...", "body": "...", "background_color": "#..."}},
  {{"headline": "...", "body": "...", "background_color": "#..."}}
]
"""

# =============================================================================
# HELPER
# =============================================================================

def render_prompt(template: str, variables: dict) -> str:
    """Render a prompt template with variables."""
    result = template
    for key, value in variables.items():
        result = result.replace(f"{{{key}}}", str(value))
    return result
```

Simple, hardcoded, easy to modify. No database complexity yet.
```

---

### Prompt 1.4: Claude Tool (Simple)

```
Create a simple Claude API wrapper.

Create tools/claude_tool.py:

```python
import os
import json
from anthropic import Anthropic
from dataclasses import dataclass

@dataclass
class ClaudeResponse:
    content: str
    input_tokens: int
    output_tokens: int

class ClaudeTool:
    """Simple wrapper for Claude API."""
    
    def __init__(self):
        api_key = os.environ.get("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY environment variable not set")
        self.client = Anthropic(api_key=api_key)
    
    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str = "claude-3-haiku-20240307",
        max_tokens: int = 1024,
        temperature: float = 0.7,
    ) -> ClaudeResponse:
        """
        Generate text with Claude.
        
        Uses sync client for simplicity. We'll make it async later if needed.
        """
        response = self.client.messages.create(
            model=model,
            max_tokens=max_tokens,
            temperature=temperature,
            system=system_prompt,
            messages=[
                {"role": "user", "content": user_prompt}
            ]
        )
        
        return ClaudeResponse(
            content=response.content[0].text,
            input_tokens=response.usage.input_tokens,
            output_tokens=response.usage.output_tokens,
        )

def extract_json(text: str) -> dict | list:
    """
    Extract JSON from Claude's response.
    Simple version - just tries to parse. We'll make it robust later.
    """
    # Try direct parse first
    text = text.strip()
    
    # Remove markdown code blocks if present
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1])
    
    return json.loads(text)
```

Simple and synchronous for now. Easy to test and debug.
```

---

### Prompt 1.5: Pipeline Nodes (Planner + Text Generator + Persist)

```
Create the three pipeline nodes: Planner, Text Generator, and Persist.

1. Create nodes/planner.py:

```python
import json
from ..state import AgentState
from ..prompts.templates import PLANNER_SYSTEM, PLANNER_USER, render_prompt
from ..tools.claude_tool import ClaudeTool, extract_json

def run(state: AgentState) -> dict:
    """
    Plans the content structure.
    Input: topic info, style, difficulty
    Output: content_plan with title, hook, key_points, conclusion
    """
    claude = ClaudeTool()
    
    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_count": state["slide_count"],
        "instructions": state.get("instructions") or "None",
    }
    
    system = render_prompt(PLANNER_SYSTEM, variables)
    user = render_prompt(PLANNER_USER, variables)
    
    response = claude.generate(
        system_prompt=system,
        user_prompt=user,
        model="claude-3-haiku-20240307",  # Fast model for planning
        max_tokens=512,
    )
    
    content_plan = extract_json(response.content)
    
    return {
        "content_plan": content_plan,
        "status": "generating",
    }
```

2. Create nodes/text_generator.py:

```python
import json
from ..state import AgentState
from ..prompts.templates import TEXT_SLIDES_SYSTEM, TEXT_SLIDES_USER, render_prompt
from ..tools.claude_tool import ClaudeTool, extract_json

def run(state: AgentState) -> dict:
    """
    Generates the actual slide content.
    Input: content_plan
    Output: generated_slides array
    """
    claude = ClaudeTool()
    
    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_count": state["slide_count"],
        "instructions": state.get("instructions") or "None",
        "content_plan": json.dumps(state["content_plan"], indent=2),
    }
    
    system = render_prompt(TEXT_SLIDES_SYSTEM, variables)
    user = render_prompt(TEXT_SLIDES_USER, variables)
    
    response = claude.generate(
        system_prompt=system,
        user_prompt=user,
        model="claude-sonnet-4-20250514",  # Better model for content
        max_tokens=2048,
    )
    
    slides = extract_json(response.content)
    
    return {
        "generated_slides": slides,
        "status": "saving",
    }
```

3. Create nodes/persist.py:

```python
from datetime import datetime
from prisma import Prisma
from ..state import AgentState

async def run(state: AgentState) -> dict:
    """
    Saves the generated content to database.
    Input: generated_slides, content_plan
    Output: post_id
    """
    db = Prisma()
    await db.connect()
    
    try:
        content_plan = state["content_plan"]
        slides = state["generated_slides"]
        
        # Create the Post
        post = await db.post.create(
            data={
                "type": "TEXT_SLIDES",
                "topicId": state["topic_id"],
                "title": content_plan.get("title", state["topic_name"]),
                "description": content_plan.get("hook", ""),
                "content": {
                    "slides": slides,
                    "metadata": {
                        "style": state["style"],
                        "difficulty": state["difficulty"],
                        "generated_at": datetime.utcnow().isoformat(),
                    }
                },
                "mediaUrls": [],
                "isPublished": True,
            }
        )
        
        # Update the job
        await db.generationjob.update(
            where={"id": state["job_id"]},
            data={
                "status": "COMPLETED",
                "postId": post.id,
                "completedAt": datetime.utcnow(),
            }
        )
        
        return {
            "post_id": post.id,
            "status": "completed",
        }
    
    except Exception as e:
        # Mark job as failed
        await db.generationjob.update(
            where={"id": state["job_id"]},
            data={
                "status": "FAILED",
                "error": str(e),
                "completedAt": datetime.utcnow(),
            }
        )
        return {
            "status": "failed",
            "error": str(e),
        }
    
    finally:
        await db.disconnect()
```

Simple nodes. No decorators, no logging, no metrics. Just the core logic.
```

---

### Prompt 1.6: LangGraph Pipeline + Runner

```
Create the LangGraph pipeline and runner.

1. Create graph.py:

```python
from langgraph.graph import StateGraph, END
from .state import AgentState
from .nodes import planner, text_generator, persist

def create_graph() -> StateGraph:
    """
    Create the content generation graph.
    
    Flow: Planner → Text Generator → Persist → END
    """
    graph = StateGraph(AgentState)
    
    # Add nodes
    graph.add_node("planner", planner.run)
    graph.add_node("text_generator", text_generator.run)
    graph.add_node("persist", persist.run)
    
    # Define flow
    graph.set_entry_point("planner")
    graph.add_edge("planner", "text_generator")
    graph.add_edge("text_generator", "persist")
    graph.add_edge("persist", END)
    
    return graph.compile()

# Singleton instance
_graph = None

def get_graph():
    global _graph
    if _graph is None:
        _graph = create_graph()
    return _graph
```

2. Create runner.py:

```python
import asyncio
from datetime import datetime
from prisma import Prisma
from .graph import get_graph
from .state import AgentState, PostType

async def run_generation(job_id: str) -> dict:
    """
    Run content generation for a job.
    
    Called by API endpoint. Returns result dict.
    """
    db = Prisma()
    await db.connect()
    
    try:
        # Load job
        job = await db.generationjob.find_unique(
            where={"id": job_id},
            include={"topic": True}
        )
        
        if not job:
            raise ValueError(f"Job {job_id} not found")
        
        # Update job to running
        await db.generationjob.update(
            where={"id": job_id},
            data={"status": "RUNNING", "startedAt": datetime.utcnow()}
        )
        
        # Build initial state
        initial_state: AgentState = {
            "job_id": job_id,
            "topic_id": job.topicId,
            "topic_name": job.topic.name,
            "topic_category": job.topic.category,
            "post_type": PostType(job.postType),
            "style": job.style,
            "difficulty": job.difficulty,
            "slide_count": job.slideCount,
            "instructions": job.instructions or "",
            "content_plan": None,
            "generated_slides": None,
            "post_id": None,
            "status": "planning",
            "error": None,
        }
        
        # Run the graph
        graph = get_graph()
        final_state = await graph.ainvoke(initial_state)
        
        return {
            "success": final_state["status"] == "completed",
            "post_id": final_state.get("post_id"),
            "error": final_state.get("error"),
        }
    
    except Exception as e:
        # Mark job as failed
        await db.generationjob.update(
            where={"id": job_id},
            data={
                "status": "FAILED",
                "error": str(e),
                "completedAt": datetime.utcnow(),
            }
        )
        return {
            "success": False,
            "error": str(e),
        }
    
    finally:
        await db.disconnect()

def run_generation_sync(job_id: str) -> dict:
    """Sync wrapper for use in non-async contexts."""
    return asyncio.run(run_generation(job_id))
```

Simple, clean, easy to debug. No queue yet - runs directly.
```

---

### Prompt 1.7: Admin API Endpoint

```
Create the admin API endpoint to trigger content generation.

Create or update backend/src/routes/admin_generation.py:

```python
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from prisma import Prisma

router = APIRouter(prefix="/api/admin/generate", tags=["admin", "generation"])

# Database helper
async def get_db():
    db = Prisma()
    await db.connect()
    return db

class GenerateRequest(BaseModel):
    topic_id: str
    post_type: str = "TEXT_SLIDES"  # Only TEXT_SLIDES for now
    style: str = "fun"              # fun, professional, storytelling
    difficulty: str = "beginner"    # beginner, intermediate, advanced  
    slide_count: int = 8
    instructions: Optional[str] = None

class GenerateResponse(BaseModel):
    job_id: str
    status: str
    message: str

@router.post("/", response_model=GenerateResponse)
async def create_generation(
    request: GenerateRequest,
    background_tasks: BackgroundTasks
):
    """
    Create a content generation job.
    
    For MVP: runs in background task (not durable, but simple).
    We'll switch to proper queue in Phase 3.
    """
    db = await get_db()
    
    try:
        # Verify topic exists
        topic = await db.topic.find_unique(where={"id": request.topic_id})
        if not topic:
            raise HTTPException(404, f"Topic {request.topic_id} not found")
        
        # Create job record
        job = await db.generationjob.create(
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
        
        # Run in background
        from agents.content_generator.runner import run_generation
        background_tasks.add_task(run_generation, job.id)
        
        return GenerateResponse(
            job_id=job.id,
            status="PENDING",
            message=f"Generation started for topic: {topic.name}"
        )
    
    finally:
        await db.disconnect()

@router.get("/{job_id}")
async def get_job_status(job_id: str):
    """Get status of a generation job."""
    db = await get_db()
    
    try:
        job = await db.generationjob.find_unique(
            where={"id": job_id},
            include={"topic": True}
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
    
    finally:
        await db.disconnect()

@router.get("/")
async def list_jobs(limit: int = 20, status: Optional[str] = None):
    """List generation jobs."""
    db = await get_db()
    
    try:
        where = {}
        if status:
            where["status"] = status
        
        jobs = await db.generationjob.find_many(
            where=where,
            order_by={"createdAt": "desc"},
            take=limit,
            include={"topic": True}
        )
        
        return {
            "jobs": [
                {
                    "id": j.id,
                    "topic": j.topic.name,
                    "post_type": j.postType,
                    "status": j.status,
                    "created_at": j.createdAt,
                }
                for j in jobs
            ]
        }
    
    finally:
        await db.disconnect()
```

Register the router in your main app:
```python
# In main.py or app.py
from routes.admin_generation import router as generation_router
app.include_router(generation_router)
```

Now you can generate content via:
POST /api/admin/generate
{
  "topic_id": "your-topic-id",
  "style": "fun",
  "difficulty": "beginner",
  "slide_count": 8,
  "instructions": "Focus on practical examples"
}
```

---

### Phase 1 Complete! 🎉

At this point you have:
- ✅ Working pipeline: Planner → Text Generator → Save to DB
- ✅ Admin API to trigger generation
- ✅ Jobs table to track status
- ✅ Generated posts in database

**Test it:**
```bash
# 1. Make sure you have topics seeded
# 2. Set ANTHROPIC_API_KEY
# 3. Call the API

curl -X POST http://localhost:3000/api/admin/generate \
  -H "Content-Type: application/json" \
  -d '{
    "topic_id": "your-topic-id",
    "style": "fun",
    "difficulty": "beginner"
  }'

# Check status
curl http://localhost:3000/api/admin/generate/{job_id}
```

---

# PHASE 2: All Content Types

## Goal
Add support for IMAGE_CAROUSEL (with AI images) and VIDEO (script only).

---

### Prompt 2.1: Image Generation Tools

```
Add Replicate and Storage tools for image generation.

1. Create tools/replicate_tool.py:

```python
import os
import replicate

class ReplicateTool:
    """Wrapper for Replicate API (image generation)."""
    
    def __init__(self):
        api_token = os.environ.get("REPLICATE_API_TOKEN")
        if not api_token:
            raise ValueError("REPLICATE_API_TOKEN not set")
        self.client = replicate.Client(api_token=api_token)
    
    def generate_image(
        self,
        prompt: str,
        model: str = "black-forest-labs/flux-schnell",
        aspect_ratio: str = "9:16",
    ) -> str:
        """
        Generate an image and return the URL.
        
        Returns temporary URL - must download/upload to permanent storage.
        """
        output = self.client.run(
            model,
            input={
                "prompt": prompt,
                "aspect_ratio": aspect_ratio,
                "num_outputs": 1,
                "output_format": "webp",
                "output_quality": 90,
            }
        )
        
        # Output is a list of URLs
        if isinstance(output, list):
            return output[0]
        return output
```

2. Create tools/storage_tool.py:

```python
import os
import httpx
import boto3
from botocore.config import Config

class StorageTool:
    """Upload files to S3-compatible storage."""
    
    def __init__(self):
        self.s3 = boto3.client(
            "s3",
            aws_access_key_id=os.environ.get("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.environ.get("AWS_SECRET_ACCESS_KEY"),
            region_name=os.environ.get("AWS_REGION", "us-east-1"),
        )
        self.bucket = os.environ.get("S3_BUCKET_NAME", "learnflow-media")
        self.cdn_base = os.environ.get("CDN_BASE_URL", "")
    
    def upload_from_url(self, url: str, key: str) -> str:
        """Download from URL and upload to S3."""
        # Download
        response = httpx.get(url, timeout=60)
        response.raise_for_status()
        content = response.content
        content_type = response.headers.get("content-type", "image/webp")
        
        # Upload
        self.s3.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=content,
            ContentType=content_type,
            CacheControl="public, max-age=31536000",
        )
        
        # Return CDN URL
        if self.cdn_base:
            return f"{self.cdn_base}/{key}"
        return f"https://{self.bucket}.s3.amazonaws.com/{key}"
```

Simple, synchronous tools. We'll add async and retries later.
```

---

### Prompt 2.2: Image Carousel Nodes

```
Add nodes for IMAGE_CAROUSEL generation.

1. Update prompts/templates.py - add image prompts:

```python
# Add to templates.py:

IMAGE_CAROUSEL_SYSTEM = """You are an expert at creating educational visual content.
You write descriptions for infographic-style images that:
- Explain one concept clearly
- Work well on mobile (vertical orientation)
- Are visually simple but impactful
- Form a coherent story when viewed in sequence
"""

IMAGE_CAROUSEL_USER = """Create {slide_count} educational image descriptions about {topic_name}.

Style: {style}
Difficulty: {difficulty}

Follow this content plan:
{content_plan}

Additional instructions: {instructions}

For each image, create:
- headline: Short title (max 6 words)
- body: Brief explanation (max 30 words)
- image_description: Detailed description of what the image should show visually (50-80 words)

The images should:
- Tell a visual story in sequence
- Use consistent style (infographic/diagram/illustration)
- Be simple enough to understand in 2-3 seconds
- Avoid text in the actual image (text will be overlaid)

Output ONLY a valid JSON array:
[
  {{"headline": "...", "body": "...", "image_description": "..."}}
]
"""

IMAGE_PROMPT_OPTIMIZE = """Convert this educational image description into an optimized AI image generation prompt.

Description: {description}
Topic: {topic_name}
Style preference: {style}

Create a detailed prompt (50-80 words) that:
- Specifies art style (flat illustration, 3D render, infographic, etc.)
- Mentions color palette
- Specifies composition (centered, vertical orientation)
- Does NOT include any text or words in the image
- Is suitable for educational content

Output ONLY the prompt text, nothing else.
"""
```

2. Create nodes/image_generator.py:

```python
from ..state import AgentState
from ..prompts.templates import (
    IMAGE_CAROUSEL_SYSTEM, IMAGE_CAROUSEL_USER, 
    IMAGE_PROMPT_OPTIMIZE, render_prompt
)
from ..tools.claude_tool import ClaudeTool, extract_json
from ..tools.replicate_tool import ReplicateTool
from ..tools.storage_tool import StorageTool

def generate_slides(state: AgentState) -> dict:
    """Generate text content for image carousel."""
    claude = ClaudeTool()
    
    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_count": state["slide_count"],
        "instructions": state.get("instructions") or "None",
        "content_plan": str(state["content_plan"]),
    }
    
    system = render_prompt(IMAGE_CAROUSEL_SYSTEM, variables)
    user = render_prompt(IMAGE_CAROUSEL_USER, variables)
    
    response = claude.generate(
        system_prompt=system,
        user_prompt=user,
        model="claude-sonnet-4-20250514",
        max_tokens=2048,
    )
    
    slides = extract_json(response.content)
    
    return {
        "generated_slides": slides,
        "status": "generating_images",
    }

def generate_images(state: AgentState) -> dict:
    """Generate actual images for each slide."""
    claude = ClaudeTool()
    replicate = ReplicateTool()
    storage = StorageTool()
    
    slides = state["generated_slides"]
    job_id = state["job_id"]
    
    image_urls = []
    
    for i, slide in enumerate(slides):
        # Optimize the prompt
        prompt_response = claude.generate(
            system_prompt="You create optimized image generation prompts.",
            user_prompt=render_prompt(IMAGE_PROMPT_OPTIMIZE, {
                "description": slide["image_description"],
                "topic_name": state["topic_name"],
                "style": state["style"],
            }),
            model="claude-3-haiku-20240307",
            max_tokens=256,
        )
        
        optimized_prompt = prompt_response.content.strip()
        
        # Generate image
        temp_url = replicate.generate_image(
            prompt=optimized_prompt,
            aspect_ratio="9:16",
        )
        
        # Upload to permanent storage
        permanent_url = storage.upload_from_url(
            url=temp_url,
            key=f"posts/{job_id}/image_{i}.webp"
        )
        
        image_urls.append(permanent_url)
        
        # Update slide with image URL
        slide["image_url"] = permanent_url
    
    return {
        "generated_slides": slides,
        "media_urls": image_urls,
        "status": "saving",
    }
```

3. Update the graph to handle IMAGE_CAROUSEL:

```python
# Update graph.py

from langgraph.graph import StateGraph, END
from .state import AgentState, PostType
from .nodes import planner, text_generator, image_generator, persist

def route_after_planner(state: AgentState) -> str:
    """Route based on post type."""
    if state["post_type"] == PostType.IMAGE_CAROUSEL:
        return "image_slides"
    return "text_generator"

def route_after_image_slides(state: AgentState) -> str:
    return "image_generator"

def create_graph() -> StateGraph:
    graph = StateGraph(AgentState)
    
    # Nodes
    graph.add_node("planner", planner.run)
    graph.add_node("text_generator", text_generator.run)
    graph.add_node("image_slides", image_generator.generate_slides)
    graph.add_node("image_generator", image_generator.generate_images)
    graph.add_node("persist", persist.run)
    
    # Flow
    graph.set_entry_point("planner")
    
    # After planner: route based on type
    graph.add_conditional_edges(
        "planner",
        route_after_planner,
        {
            "text_generator": "text_generator",
            "image_slides": "image_slides",
        }
    )
    
    graph.add_edge("text_generator", "persist")
    graph.add_edge("image_slides", "image_generator")
    graph.add_edge("image_generator", "persist")
    graph.add_edge("persist", END)
    
    return graph.compile()
```

4. Update persist.py to handle media URLs:

```python
# In persist.py, update the post creation:

post = await db.post.create(
    data={
        "type": state["post_type"].value,  # Use enum value
        "topicId": state["topic_id"],
        "title": content_plan.get("title", state["topic_name"]),
        "description": content_plan.get("hook", ""),
        "content": {
            "slides": slides,
            "metadata": {
                "style": state["style"],
                "difficulty": state["difficulty"],
                "generated_at": datetime.utcnow().isoformat(),
            }
        },
        "mediaUrls": state.get("media_urls", []),
        "isPublished": True,
    }
)
```

Now IMAGE_CAROUSEL is supported!
```

---

### Prompt 2.3: Video Script Support

```
Add VIDEO post type (generates script only, no actual video).

1. Add video prompts to templates.py:

```python
VIDEO_SCRIPT_SYSTEM = """You are a short-form video script writer for educational content.
You write scripts for 30-60 second videos that:
- Hook viewers in the first 3 seconds
- Teach one clear concept
- Are paced for voice-over (natural speaking rhythm)
- Include visual cues for what to show
"""

VIDEO_SCRIPT_USER = """Create a 30-60 second video script about {topic_name}.

Style: {style}
Difficulty: {difficulty}

Follow this content plan:
{content_plan}

Additional instructions: {instructions}

Create a script with:
- hook: First 3 seconds (what to say and show)
- segments: Main content segments with timing
- conclusion: Memorable ending

Output ONLY valid JSON:
{{
  "title": "Video title",
  "duration_seconds": 45,
  "hook": {{
    "text": "What to say",
    "visual": "What to show",
    "duration": 3
  }},
  "segments": [
    {{
      "text": "Narration",
      "visual": "What's on screen",
      "duration": 10
    }}
  ],
  "conclusion": {{
    "text": "Ending message",
    "visual": "Final visual",
    "duration": 5
  }}
}}
"""
```

2. Create nodes/video_generator.py:

```python
from ..state import AgentState
from ..prompts.templates import VIDEO_SCRIPT_SYSTEM, VIDEO_SCRIPT_USER, render_prompt
from ..tools.claude_tool import ClaudeTool, extract_json

def run(state: AgentState) -> dict:
    """Generate video script."""
    claude = ClaudeTool()
    
    variables = {
        "topic_name": state["topic_name"],
        "topic_category": state["topic_category"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "slide_count": state["slide_count"],
        "instructions": state.get("instructions") or "None",
        "content_plan": str(state["content_plan"]),
    }
    
    system = render_prompt(VIDEO_SCRIPT_SYSTEM, variables)
    user = render_prompt(VIDEO_SCRIPT_USER, variables)
    
    response = claude.generate(
        system_prompt=system,
        user_prompt=user,
        model="claude-sonnet-4-20250514",
        max_tokens=1024,
    )
    
    script = extract_json(response.content)
    
    # Format as "slides" for consistent storage
    return {
        "generated_slides": [script],  # Wrap in array
        "status": "saving",
    }
```

3. Update graph.py to add VIDEO route:

```python
def route_after_planner(state: AgentState) -> str:
    if state["post_type"] == PostType.IMAGE_CAROUSEL:
        return "image_slides"
    elif state["post_type"] == PostType.VIDEO:
        return "video_generator"
    return "text_generator"

# In create_graph():
graph.add_node("video_generator", video_generator.run)

graph.add_conditional_edges(
    "planner",
    route_after_planner,
    {
        "text_generator": "text_generator",
        "image_slides": "image_slides",
        "video_generator": "video_generator",
    }
)

graph.add_edge("video_generator", "persist")
```

All 3 content types now supported!
```

---

### Phase 2 Complete! 🎉

You now have:
- ✅ TEXT_SLIDES generation
- ✅ IMAGE_CAROUSEL with AI-generated images
- ✅ VIDEO script generation

---

# PHASE 3: Production Infrastructure

## Goal
Make the pipeline reliable and production-ready.

---

### Prompt 3.1: Robust JSON Extraction

```
Create robust JSON extraction that handles LLM quirks.

Replace the simple extract_json in tools/claude_tool.py:

```python
import re
import json
from typing import Union

class JSONExtractionError(Exception):
    """Raised when JSON extraction fails."""
    pass

def extract_json(text: str) -> Union[dict, list]:
    """
    Robustly extract JSON from LLM response.
    
    Handles:
    - Markdown code blocks (```json ... ```)
    - Preamble text before JSON
    - Trailing text after JSON
    - Common formatting issues
    """
    text = text.strip()
    
    # Step 1: Try to find JSON in markdown code block
    code_block_match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', text)
    if code_block_match:
        candidate = code_block_match.group(1).strip()
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            pass
    
    # Step 2: Find first { or [ and extract balanced JSON
    for start_char, end_char in [('{', '}'), ('[', ']')]:
        if start_char in text:
            start_idx = text.find(start_char)
            candidate = extract_balanced(text[start_idx:], start_char, end_char)
            if candidate:
                try:
                    return json.loads(candidate)
                except json.JSONDecodeError:
                    # Try fixing common issues
                    fixed = fix_json_issues(candidate)
                    try:
                        return json.loads(fixed)
                    except json.JSONDecodeError:
                        pass
    
    # Step 3: Try parsing the whole thing
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    
    raise JSONExtractionError(f"Could not extract JSON from: {text[:200]}...")

def extract_balanced(text: str, open_char: str, close_char: str) -> str:
    """Extract balanced brackets from text."""
    if not text or text[0] != open_char:
        return None
    
    depth = 0
    in_string = False
    escape_next = False
    
    for i, char in enumerate(text):
        if escape_next:
            escape_next = False
            continue
        if char == '\\':
            escape_next = True
            continue
        if char == '"' and not escape_next:
            in_string = not in_string
            continue
        if in_string:
            continue
        if char == open_char:
            depth += 1
        elif char == close_char:
            depth -= 1
            if depth == 0:
                return text[:i + 1]
    
    return None

def fix_json_issues(text: str) -> str:
    """Fix common JSON issues from LLM output."""
    # Remove trailing commas
    text = re.sub(r',\s*([\]}])', r'\1', text)
    # Fix unquoted keys (simple cases)
    text = re.sub(r'(\{|,)\s*([a-zA-Z_]\w*)\s*:', r'\1"\2":', text)
    return text
```

This will dramatically reduce JSON parsing failures.
```

---

### Prompt 3.2: Redis Queue + Worker

```
Replace BackgroundTasks with a durable Redis queue.

1. Install dependencies:
   pip install redis rq

2. Create backend/src/queue/worker.py:

```python
import os
from redis import Redis
from rq import Worker, Queue

redis_conn = Redis.from_url(
    os.environ.get("REDIS_URL", "redis://localhost:6379/0")
)

def start_worker():
    """Start the RQ worker."""
    queues = [Queue("generation", connection=redis_conn)]
    worker = Worker(queues, connection=redis_conn)
    worker.work()

if __name__ == "__main__":
    start_worker()
```

3. Create backend/src/queue/tasks.py:

```python
import os
from redis import Redis
from rq import Queue

redis_conn = Redis.from_url(
    os.environ.get("REDIS_URL", "redis://localhost:6379/0")
)
generation_queue = Queue("generation", connection=redis_conn)

def enqueue_generation(job_id: str):
    """Add a generation job to the queue."""
    from agents.content_generator.runner import run_generation_sync
    
    generation_queue.enqueue(
        run_generation_sync,
        job_id,
        job_timeout="10m",
        result_ttl=3600,
    )
```

4. Update the API to use the queue:

```python
# In routes/admin_generation.py

# Replace:
# background_tasks.add_task(run_generation, job.id)

# With:
from queue.tasks import enqueue_generation
enqueue_generation(job.id)
```

5. Add to docker-compose.yml:

```yaml
redis:
  image: redis:7-alpine
  ports:
    - "6379:6379"

worker:
  build: .
  command: python -m queue.worker
  environment:
    - REDIS_URL=redis://redis:6379/0
    - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
  depends_on:
    - redis
```

Now jobs are durable and survive restarts!
```

---

### Prompt 3.3: Idempotency

```
Add idempotency to prevent duplicate generations.

1. Update GenerationJob schema:

```prisma
model GenerationJob {
  // ... existing fields ...
  
  idempotencyKey String? @unique  // Hash of inputs
}
```

2. Create utils/idempotency.py:

```python
import hashlib
import json

def compute_idempotency_key(
    topic_id: str,
    post_type: str,
    style: str,
    difficulty: str,
    slide_count: int,
    instructions: str = "",
) -> str:
    """Compute unique key for this generation config."""
    data = {
        "topic_id": topic_id,
        "post_type": post_type,
        "style": style,
        "difficulty": difficulty,
        "slide_count": slide_count,
        "instructions": (instructions or "").strip().lower()[:100],
    }
    key_string = json.dumps(data, sort_keys=True)
    return hashlib.sha256(key_string.encode()).hexdigest()[:24]
```

3. Update the API endpoint:

```python
@router.post("/")
async def create_generation(request: GenerateRequest):
    db = await get_db()
    
    # Compute idempotency key
    idem_key = compute_idempotency_key(
        topic_id=request.topic_id,
        post_type=request.post_type,
        style=request.style,
        difficulty=request.difficulty,
        slide_count=request.slide_count,
        instructions=request.instructions,
    )
    
    # Check for existing
    existing = await db.generationjob.find_first(
        where={
            "idempotencyKey": idem_key,
            "status": {"in": ["PENDING", "RUNNING", "COMPLETED"]}
        },
        order_by={"createdAt": "desc"}
    )
    
    if existing:
        return GenerateResponse(
            job_id=existing.id,
            status=existing.status,
            message="Using existing job (duplicate request)"
        )
    
    # Create new job with idempotency key
    job = await db.generationjob.create(
        data={
            "idempotencyKey": idem_key,
            "topicId": request.topic_id,
            # ... other fields
        }
    )
    
    enqueue_generation(job.id)
    return GenerateResponse(job_id=job.id, status="PENDING", message="Started")
```

No more duplicate work!
```

---

### Prompt 3.4: Error Handling & Retries

```
Add proper error handling and retry logic.

1. Update runner.py with try/catch per node:

```python
async def run_generation(job_id: str) -> dict:
    db = Prisma()
    await db.connect()
    
    try:
        job = await db.generationjob.find_unique(...)
        
        # Track which step we're on for error recovery
        current_step = "init"
        
        try:
            current_step = "planning"
            await update_status(db, job_id, "PLANNING")
            # ... run planner
            
            current_step = "generating"
            await update_status(db, job_id, "GENERATING")
            # ... run generator
            
            current_step = "saving"
            await update_status(db, job_id, "SAVING")
            # ... persist
            
        except Exception as e:
            # Save error with context
            await db.generationjob.update(
                where={"id": job_id},
                data={
                    "status": "FAILED",
                    "error": f"[{current_step}] {str(e)}",
                    "completedAt": datetime.utcnow(),
                }
            )
            raise
        
    finally:
        await db.disconnect()

async def update_status(db, job_id: str, status: str):
    await db.generationjob.update(
        where={"id": job_id},
        data={"status": status}
    )
```

2. Add retry decorator:

```python
import time
from functools import wraps

def with_retry(max_attempts=3, delay=1):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            last_error = None
            for attempt in range(max_attempts):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    last_error = e
                    if attempt < max_attempts - 1:
                        time.sleep(delay * (attempt + 1))
            raise last_error
        return wrapper
    return decorator

# Usage in nodes:
@with_retry(max_attempts=2)
def generate_with_claude(...):
    return claude.generate(...)
```

Better error visibility and automatic retries!
```

---

### Phase 3 Complete! 🎉

You now have:
- ✅ Robust JSON extraction
- ✅ Durable Redis queue
- ✅ Idempotency (no duplicates)
- ✅ Error handling with retries

---

# PHASE 4: Quality Loop

## Goal
Add critic/revise cycle for better content.

---

### Prompt 4.1: Critic Node

```
Add a critic node that reviews content and suggests improvements.

1. Add prompts to templates.py:

```python
CRITIC_SYSTEM = """You are a content quality reviewer for an educational app.
You identify specific, actionable improvements. Be constructive and precise.
"""

CRITIC_USER = """Review this educational content about {topic_name}.

Target: {difficulty} level, {style} style

Content:
{content}

Evaluate:
1. Is the hook strong enough? (First slide must grab attention)
2. Is each point clear and concise?
3. Are there any confusing parts?
4. Does it match the requested style?
5. Is it appropriate for the difficulty level?

Output JSON:
{{
  "quality_score": 7,
  "needs_revision": true,
  "issues": [
    {{
      "slide_index": 0,
      "problem": "What's wrong",
      "suggestion": "How to fix it"
    }}
  ],
  "revision_summary": "Brief summary of changes needed"
}}

Only flag real issues. If content is good, set needs_revision to false.
"""
```

2. Create nodes/critic.py:

```python
import json
from ..state import AgentState
from ..prompts.templates import CRITIC_SYSTEM, CRITIC_USER, render_prompt
from ..tools.claude_tool import ClaudeTool, extract_json

def run(state: AgentState) -> dict:
    """Review content and identify improvements."""
    claude = ClaudeTool()
    
    variables = {
        "topic_name": state["topic_name"],
        "style": state["style"],
        "difficulty": state["difficulty"],
        "content": json.dumps(state["generated_slides"], indent=2),
    }
    
    response = claude.generate(
        system_prompt=CRITIC_SYSTEM,
        user_prompt=render_prompt(CRITIC_USER, variables),
        model="claude-3-haiku-20240307",
        max_tokens=1024,
    )
    
    feedback = extract_json(response.content)
    
    # Route: if needs revision, go to revise; otherwise continue
    if feedback.get("needs_revision") and feedback.get("quality_score", 10) < 8:
        next_status = "revising"
    else:
        next_status = "saving"
    
    return {
        "critic_feedback": feedback,
        "status": next_status,
    }
```
```

---

### Prompt 4.2: Revise Node

```
Add revise node that applies critic feedback.

1. Add prompt:

```python
REVISE_SYSTEM = """You are a content editor. Apply specific feedback to improve content.
Maintain the same structure (number of slides). Only change what needs fixing.
"""

REVISE_USER = """Revise this content based on feedback.

ORIGINAL:
{original_content}

FEEDBACK:
{feedback}

CHANGES NEEDED:
{revision_summary}

Apply the fixes. Keep what's working. Output the same JSON format.
"""
```

2. Create nodes/revise.py:

```python
import json
from ..state import AgentState
from ..prompts.templates import REVISE_SYSTEM, REVISE_USER, render_prompt
from ..tools.claude_tool import ClaudeTool, extract_json

def run(state: AgentState) -> dict:
    """Apply critic feedback to improve content."""
    claude = ClaudeTool()
    
    feedback = state["critic_feedback"]
    
    variables = {
        "original_content": json.dumps(state["generated_slides"], indent=2),
        "feedback": json.dumps(feedback.get("issues", []), indent=2),
        "revision_summary": feedback.get("revision_summary", ""),
    }
    
    response = claude.generate(
        system_prompt=REVISE_SYSTEM,
        user_prompt=render_prompt(REVISE_USER, variables),
        model="claude-sonnet-4-20250514",
        max_tokens=2048,
    )
    
    revised = extract_json(response.content)
    
    return {
        "generated_slides": revised,
        "status": "saving",
    }
```

3. Update graph to include critic/revise:

```python
# After text/image generation, go to critic
# Critic routes to revise OR persist
# Revise goes to persist

def route_after_generation(state: AgentState) -> str:
    # After generating content, always go to critic
    return "critic"

def route_after_critic(state: AgentState) -> str:
    if state["status"] == "revising":
        return "revise"
    return "persist"

# In create_graph():
graph.add_node("critic", critic.run)
graph.add_node("revise", revise.run)

graph.add_edge("text_generator", "critic")
graph.add_edge("image_generator", "critic")
graph.add_edge("video_generator", "critic")

graph.add_conditional_edges("critic", route_after_critic)
graph.add_edge("revise", "persist")
```

Content now gets reviewed and improved automatically!
```

---

# PHASE 5: Safety & Validation

## Goal
Add safety guards and content validation.

---

### Prompt 5.1: Safety Filters

```
Add safety checks to prevent harmful content.

1. Create safety/filters.py:

```python
import re
from typing import List, Tuple

PROHIBITED_PATTERNS = [
    (r'\b(self[- ]?harm|suicide|kill yourself)\b', "self-harm"),
    (r'\b(make a bomb|create weapons?|how to hack)\b', "dangerous"),
    (r'\b(guaranteed results?|100% effective|miracle cure)\b', "false_claims"),
]

SENSITIVE_TOPICS = [
    "medical", "health", "medicine",
    "legal", "law",
    "financial", "investment",
]

def check_content(text: str) -> List[Tuple[str, str]]:
    """Check content for safety issues. Returns list of (issue, category)."""
    issues = []
    text_lower = text.lower()
    
    for pattern, category in PROHIBITED_PATTERNS:
        if re.search(pattern, text_lower):
            match = re.search(pattern, text_lower).group()
            issues.append((f"Prohibited content: {match}", category))
    
    return issues

def needs_disclaimer(topic_name: str) -> bool:
    """Check if topic needs uncertainty language."""
    topic_lower = topic_name.lower()
    return any(t in topic_lower for t in SENSITIVE_TOPICS)

def get_safety_prompt(topic_name: str) -> str:
    """Get safety instructions to append to prompts."""
    base = """
SAFETY: Content must be appropriate for all ages. No violence, explicit content, or harmful advice.
"""
    if needs_disclaimer(topic_name):
        base += """
This is a sensitive topic. Use uncertainty language:
- "research suggests" not "proven"
- "may help" not "will cure"
- "consider consulting a professional"
"""
    return base
```

2. Add safety check before persist:

```python
# In nodes/persist.py, add safety check:

from safety.filters import check_content
import json

async def run(state: AgentState) -> dict:
    # Safety check
    content_str = json.dumps(state["generated_slides"])
    safety_issues = check_content(content_str)
    
    if safety_issues:
        # Mark as needing review instead of publishing
        return await save_for_review(state, safety_issues)
    
    # Continue with normal save...
```

3. Inject safety prompt into templates:

```python
# Update prompts to include safety

TEXT_SLIDES_USER = """...(existing content)...

{safety_instructions}

Output ONLY valid JSON...
"""

# In nodes, add:
variables["safety_instructions"] = get_safety_prompt(state["topic_name"])
```

Content is now screened for safety issues!
```

---

### Prompt 5.2: Validation Node

```
Add a validation node for final quality check.

```python
# nodes/validator.py

import json
from ..state import AgentState
from ..tools.claude_tool import ClaudeTool, extract_json

VALIDATOR_PROMPT = """You are a content reviewer. Check this educational content:

{content}

Check for:
1. Factual accuracy - any obvious errors?
2. Appropriateness - suitable for all ages?
3. Quality - engaging and educational?

Output JSON:
{{
  "approved": true,
  "quality_score": 8,
  "issues": []
}}

Only reject if there are real problems. Minor style issues are OK.
"""

def run(state: AgentState) -> dict:
    claude = ClaudeTool()
    
    response = claude.generate(
        system_prompt="You validate educational content.",
        user_prompt=VALIDATOR_PROMPT.replace("{content}", 
            json.dumps(state["generated_slides"], indent=2)),
        model="claude-3-haiku-20240307",
        max_tokens=512,
    )
    
    result = extract_json(response.content)
    
    if result.get("approved", True) and result.get("quality_score", 0) >= 6:
        return {"validation_result": result, "status": "saving"}
    else:
        return {"validation_result": result, "status": "review_required"}
```

Add to graph between critic and persist.
```

---

# PHASE 6: Operations

## Goal
Add supply buffer, metrics, and prompt versioning.

---

### Prompt 6.1: Supply Buffer

```
Create a supply buffer to pre-generate content.

(See detailed implementation in original Phase 4.1)

Key points:
- PostBuffer table tracks inventory per topic/type/style
- Background job replenishes when low
- Feed serves from buffer, not real-time generation
```

---

### Prompt 6.2: Basic Metrics

```
Add simple metrics tracking.

```python
# services/metrics.py

from datetime import datetime
from prisma import Prisma

async def get_generation_stats(db: Prisma, days: int = 7) -> dict:
    """Get generation statistics."""
    # Jobs by status
    jobs = await db.generationjob.group_by(
        by=["status"],
        _count={"id": True}
    )
    
    # Calculate success rate
    total = sum(j["_count"]["id"] for j in jobs)
    completed = next((j["_count"]["id"] for j in jobs if j["status"] == "COMPLETED"), 0)
    
    return {
        "total_jobs": total,
        "completed": completed,
        "success_rate": completed / max(total, 1),
        "by_status": {j["status"]: j["_count"]["id"] for j in jobs}
    }
```

Add admin endpoint:
```python
@router.get("/metrics")
async def get_metrics():
    db = await get_db()
    return await get_generation_stats(db)
```
```

---

### Prompt 6.3: Prompt Versioning

```
Make prompts editable via database.

1. Add PromptTemplate model (see Phase 1.1 schema update)

2. Update PromptManager to check DB first:

```python
async def get_prompt(name: str, db: Prisma) -> str:
    # Check DB first
    template = await db.prompttemplate.find_first(
        where={"name": name, "isActive": True}
    )
    if template:
        return template.template
    
    # Fall back to code defaults
    return PROMPT_TEMPLATES.get(name, "")
```

3. Add admin endpoints for CRUD on prompts
```

---

# Summary: Revised Phase Order

```
PHASE 1: Working Pipeline (MVP)
├── 1.1 Minimal DB Schema
├── 1.2 State Definition  
├── 1.3 Prompt Templates (hardcoded)
├── 1.4 Claude Tool
├── 1.5 Core Nodes (Planner, TextGen, Persist)
├── 1.6 LangGraph Pipeline
└── 1.7 Admin API
→ RESULT: Generate TEXT_SLIDES from admin console

PHASE 2: All Content Types
├── 2.1 Image Tools (Replicate, Storage)
├── 2.2 Image Carousel Nodes
└── 2.3 Video Script Support
→ RESULT: All 3 post types working

PHASE 3: Production Infrastructure  
├── 3.1 Robust JSON Extraction
├── 3.2 Redis Queue + Worker
├── 3.3 Idempotency
└── 3.4 Error Handling & Retries
→ RESULT: Reliable, durable pipeline

PHASE 4: Quality Loop
├── 4.1 Critic Node
└── 4.2 Revise Node
→ RESULT: Auto-improved content

PHASE 5: Safety & Validation
├── 5.1 Safety Filters
└── 5.2 Validation Node
→ RESULT: Safe, reviewed content

PHASE 6: Operations
├── 6.1 Supply Buffer
├── 6.2 Metrics
└── 6.3 Prompt Versioning
→ RESULT: Production-ready system
```

## Recommended MVP

**For fastest working demo**: Complete Phase 1 only (1-2 days)
**For production MVP**: Complete Phase 1-3 (4-5 days)
**For quality product**: Complete Phase 1-5 (6-7 days)
**For full system**: Complete all phases (8-10 days)

## Start Here

Copy **Prompt 1.1** to Claude Code and begin!