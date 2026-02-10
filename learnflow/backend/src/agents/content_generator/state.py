from typing import TypedDict, Optional, List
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
    style: str  # "fun", "professional", "storytelling"
    difficulty: str  # "beginner", "intermediate", "advanced"
    slide_count: int
    instructions: str  # Additional instructions

    # Content fine-tuning (all optional — agent uses smart defaults)
    tone: Optional[str]  # "casual", "academic", "conversational", "dramatic"
    hook_type: Optional[str]  # Specific hook type to use
    target_audience: Optional[str]  # "gen_z", "millennials", "professionals", etc.

    # Video-specific
    video_duration: Optional[int]  # Target duration in seconds
    loop_type: Optional[str]  # "story", "visual", "audio"

    # SEO
    keywords: Optional[List[str]]  # Target keywords for search optimization

    # Series
    series_name: Optional[str]
    series_part: Optional[int]

    # Publishing
    auto_publish: bool

    # Pipeline outputs
    content_plan: Optional[dict]  # From planner
    generated_slides: Optional[List[dict]]  # From text_generator / image_generator
    media_urls: Optional[List[str]]  # From image_generator

    # Final output
    post_id: Optional[str]

    # Status tracking
    status: str  # "planning", "generating", "saving", "completed", "failed"
    error: Optional[str]
