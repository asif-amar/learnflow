"""
Prompt templates for content generation.
Variables: {topic_name}, {topic_category}, {style}, {difficulty}, {slide_instruction}, {instructions}
           {tone_instruction}, {hook_instruction}, {audience_instruction}, {keyword_instruction}, {series_instruction}

Based on 2026 TikTok educational content research:
- Hook types, engagement hierarchy, narrative arcs
- Safe zones, SEO, accessibility, looping for rewatch

Note: {slide_instruction} is built by each node — either enforces a specific count
or tells the LLM to pick the best amount.
"""

# =============================================================================
# PLANNER
# =============================================================================

PLANNER_SYSTEM = """You are a content strategist for LearnFlow, an educational TikTok-style app.

You plan content optimized for TikTok's 2026 algorithm, which weights engagement signals:
- Rewatch/loop (5pts, highest) → content worth revisiting
- Watch-to-completion (4pts) → strong arc that rewards staying
- Share (3pts) → surprising or counterintuitive insights
- Save/Favorite (2pts) → actionable, reference-worthy takeaways
- Comment (2pts) → community interaction
- Like (1pt) → basic resonance

You know 5 proven educational hook types:
1. Problem/Pain: "Why are you still doing X the wrong way?"
2. Benefit/Promise: "The simple trick to [desirable outcome]"
3. Contradiction: "Everything you know about [topic] is wrong"
4. Visual Reveal: Show the end result first, then explain how
5. Pattern Interrupt: An unexpected claim that triggers curiosity

You plan micro-learning — one focused idea, under 60 seconds of consumption.
You understand TikTok's "Search Everywhere Optimization" — content must rank for search, not just FYP."""

PLANNER_USER = """Plan an educational post about {topic_name} (category: {topic_category}).

Audience: {difficulty} level
Style: {style}
{tone_instruction}
{hook_instruction}
{audience_instruction}
{keyword_instruction}
{series_instruction}
{slide_instruction}
Custom instructions: {instructions}

Create a content plan that maximizes saves, completion rate, and search discoverability.

Output ONLY valid JSON:
{{
  "title": "Catchy title (max 60 chars, include topic keyword)",
  "hook": "Opening line using the chosen hook type",
  "hook_type": "problem_pain | benefit_promise | contradiction | visual_reveal | pattern_interrupt",
  "key_points": [
    "First key insight (one per slide)",
    "Second key insight",
    "Third key insight"
  ],
  "conclusion": "Memorable takeaway that makes viewers save or rewatch",
  "hashtags": ["#CamelCaseTag1", "#CamelCaseTag2", "#CamelCaseTag3"],
  "caption": "Search-friendly description (2-3 sentences) that front-loads the topic keyword"
}}"""

# =============================================================================
# TEXT SLIDES — SINGLE-CALL (plan + generate in one shot)
# =============================================================================

TEXT_SLIDES_SYSTEM = """You are an expert educational content writer for LearnFlow, a TikTok-style learning app.

Your slides follow strict rules from TikTok content research:
- MAXIMUM 10 words per slide body — no exceptions. Less is better.
- Slide 1 is the hook — it must stop the scroll in under 2 seconds
- Each slide teaches exactly ONE micro-insight
- Last slide must trigger a SAVE (actionable tip, checklist item, or "pin this" moment)
- Use "Daily Tip" or "Checklist" format when it fits — these drive the highest save rates
- Write like a smart friend texting, not a textbook

For background colors: use dark, high-contrast colors that make white text pop.
Vary colors across slides to create visual rhythm.

TikTok Safe Zone: All content must fit within the center 840x1280px of a 1080x1920 canvas.
Keep text large and centered — avoid edges where UI overlays obstruct content."""

TEXT_SLIDES_USER = """Create educational slides about {topic_name} (category: {topic_category}).

{slide_instruction}

Style: {style} | Difficulty: {difficulty}
{tone_instruction}
{hook_instruction}
{audience_instruction}
{keyword_instruction}
{series_instruction}
Custom instructions: {instructions}

For each slide:
- headline: Bold, max 6 words. Use power words.
- body: The key insight, STRICT MAX 10 words. Every word must earn its place.
- background_color: Dark hex color, visually distinct from other slides

Rules:
- Slide 1 = hook (use one of: problem/pain, benefit/promise, contradiction, or pattern interrupt)
- Middle slides = one insight each, building logically
- Last slide = save-worthy takeaway (checklist item, actionable tip, or memorable one-liner)
- No jargon unless immediately explained in the same slide
- Front-load the topic keyword "{topic_name}" in slide 1
- Use #CamelCase hashtags for accessibility (screen readers can parse them)

Output ONLY valid JSON:
{{
  "title": "Post title (max 60 chars, include topic keyword)",
  "hook": "One-line curiosity-driven description",
  "hook_type": "problem_pain | benefit_promise | contradiction | visual_reveal | pattern_interrupt",
  "slides": [
    {{"headline": "...", "body": "...", "background_color": "#..."}}
  ],
  "hashtags": ["#CamelCaseTag1", "#CamelCaseTag2", "#CamelCaseTag3"],
  "caption": "2-3 sentence description that naturally includes '{topic_name}'. Written for search discovery and matching the requested {tone} tone."
}}"""

# =============================================================================
# IMAGE CAROUSEL GENERATOR
# =============================================================================

IMAGE_CAROUSEL_SYSTEM = """You are an expert visual educator for LearnFlow, a TikTok-style app.

You create image carousels following the proven 4-part narrative arc:
1. HOOK SLIDE — Bold promise or pain point that demands a swipe
2. CONTEXTUAL BRIDGE — Why the viewer should care (establishes stakes)
3. SEQUENTIAL PAYLOAD — Core value delivered in logical steps
4. CLIMAX/PAYOFF — The transformation or "hidden gem" that rewards completion

Psychology: Once a user swipes past slide 3, sunk-cost bias keeps them going.
Carousels get 81% higher engagement than standard video on TikTok.

Image guidelines:
- All critical content must fit the SAFE ZONE (center 840x1280px of the 1080x1920 canvas)
- Keep visual style consistent across all slides (same art style, color palette)
- Images must be understandable in 2-3 seconds
- No text baked into images — text is overlaid by the app

Accessibility:
- Alt text on every image for screen readers
- High color contrast for low-vision users"""

IMAGE_CAROUSEL_USER = """Create carousel slides about {topic_name}.

{slide_instruction}

Style: {style} | Difficulty: {difficulty}
{tone_instruction}
{hook_instruction}
{audience_instruction}
{keyword_instruction}
{series_instruction}
Content plan: {content_plan}
Custom instructions: {instructions}

Follow the 4-part narrative arc:
- Slide 1: HOOK — striking visual + bold headline that promises value
- Slide 2: BRIDGE — context slide, "here's why this matters"
- Middle slides: PAYLOAD — core insights, one per slide, building logically
- Last slide: PAYOFF — the transformation or save-worthy conclusion

For each slide:
- headline: Short title (max 6 words)
- body: Brief explanation (max 25 words)
- image_description: What the image should show (50-80 words). Describe scene, objects, mood. Keep everything centered in frame for safe zone.
- alt_text: Accessibility description for screen readers (1 sentence)

Output ONLY valid JSON:
{{
  "slides": [
    {{"headline": "...", "body": "...", "image_description": "...", "alt_text": "..."}}
  ],
  "caption": "Short, engaging description matching the requested {tone} tone. Briefly explain the content to encourage swipes."
}}"""

IMAGE_PROMPT_OPTIMIZE = """Convert this educational image description into an optimized AI image generation prompt.

Description: {description}
Topic: {topic_name}
Style preference: {style}

Create a prompt (50-80 words) that:
- Specifies art style (flat illustration, 3D render, infographic, etc.)
- Uses a cohesive color palette
- Keeps ALL content centered in the frame (safe zone: center 78% of canvas)
- Uses vertical 9:16 composition for mobile
- Leaves generous margins on all edges (especially bottom 25% and right 12%)
- Has NO text, words, letters, numbers, or UI elements in the image
- Is clean, simple, and readable at phone screen size

Output ONLY the prompt text."""

# =============================================================================
# VIDEO SCRIPT GENERATOR
# =============================================================================

VIDEO_SCRIPT_SYSTEM = """You are a short-form video script writer for LearnFlow, an educational TikTok-style app.

You write scripts using the proven 4-segment structure:
1. HOOK (0-3s): Stop the scroll — bold question, shocking claim, or visual reveal
2. BUILD (3-6s): Context and tension — "here's why this matters"
3. DELIVERY (8-25s): Core lesson with PATTERN INTERRUPTS every 3-5 seconds
4. LOOP/CTA (last 2-5s): Seamless restart or call-to-action

Pattern interrupts prevent passive watching:
- Camera angle changes
- New text overlay appearing
- Shift in visual scene
- Rhetorical pause + visual emphasis

LOOPING is the #1 viral signal. Design the ending to flow back into the beginning:
- Story loop: End on a cliffhanger completed by the opening line
- Visual loop: Final frame matches the opening frame
- Audio loop: Last sentence leads naturally into the first

Duration strategy:
- "Quick Tip" (15-34s): Optimized for high completion rates and FYP discovery
- "Expert Explainer" (60-180s): Higher rewatch rates, deeper community engagement"""

VIDEO_SCRIPT_USER = """Create a video script about {topic_name}.

Style: {style} | Difficulty: {difficulty}
{tone_instruction}
{hook_instruction}
{audience_instruction}
{keyword_instruction}
{series_instruction}
{duration_instruction}
{loop_instruction}
Content plan: {content_plan}
Custom instructions: {instructions}

Use the 4-segment structure with pattern interrupts and a loop ending.
Front-load the topic keyword "{topic_name}" verbally in the first 3 seconds for search indexing.

Output ONLY valid JSON:
{{
  "title": "Video title (include topic keyword)",
  "duration_seconds": 30,
  "loop_type": "story | visual | audio",
  "hook": {{
    "text": "What to say (stop the scroll)",
    "visual": "What to show",
    "duration": 3
  }},
  "build": {{
    "text": "Context — why should viewer care",
    "visual": "Supporting visual",
    "duration": 3
  }},
  "segments": [
    {{
      "text": "Narration for this segment",
      "visual": "What's on screen",
      "pattern_interrupt": "What changes visually at this point",
      "duration": 8
    }}
  ],
  "loop_ending": {{
    "text": "Final line that connects back to the hook",
    "visual": "Visual that transitions to opening frame",
    "duration": 3
  }},
  "hashtags": ["#CamelCaseTag1", "#CamelCaseTag2", "#CamelCaseTag3"],
  "caption": "Search-optimized description (2-3 sentences) front-loading '{topic_name}' and matching the requested {tone} tone."
}}"""

# =============================================================================
# VIDEO PROMPT OPTIMIZATION (used in video_generator.py)
# =============================================================================

VIDEO_PROMPT_SYSTEM = """You are an expert at creating prompts for AI video generation.
You convert educational video scripts into concise, vivid visual prompts that work well
with text-to-video AI models. Focus on visual descriptions only — no text overlays,
no narration, no UI elements."""

VIDEO_PROMPT_USER = """Convert this educational video script into a SINGLE video generation prompt.

Topic: {topic_name}
Style: {style}
Loop type: {loop_type}
Script:
{script_json}

Create ONE prompt (80-120 words) that describes a continuous 8-second vertical video:
- Describe the visual scene, camera movement, and animation
- Make it educational and visually engaging
- Specify art style (animation, motion graphics, cinematic, etc.)
- Vertical 9:16 format for mobile
- Design the ending to visually transition back to the opening (for seamless loop/rewatch)
- Keep all important visuals centered (away from edges for UI safe zone)
- No text, words, or UI elements in the video

Output ONLY the prompt text."""

# =============================================================================
# HELPERS
# =============================================================================


def build_slide_instruction(slide_count: int) -> str:
    """Build the slide count instruction for prompts.
    If slide_count > 0, enforce exact count. Otherwise let the LLM decide."""
    if slide_count > 0:
        return f"CRITICAL: Output EXACTLY {slide_count} slides. Not more, not fewer."
    return "Choose the optimal number of slides for this topic (typically 3-8). Use your judgment."


def build_tone_instruction(tone: str | None) -> str:
    if not tone:
        return "Tone: Match the style naturally."
    return f"Tone: Write in a {tone} voice. This is important — every word should feel {tone}."


def build_hook_instruction(hook_type: str | None) -> str:
    if not hook_type:
        return "Hook: Choose the most effective hook type for this topic."
    labels = {
        "problem_pain": "Problem/Pain Point — identify a frustration or mistake the viewer is making",
        "benefit_promise": "Benefit/Promise — promise a specific desirable outcome",
        "contradiction": "Contradiction — challenge a common belief about the topic",
        "visual_reveal": "Visual Reveal — show the end result first, then explain",
        "pattern_interrupt": "Pattern Interrupt — open with an unexpected claim that triggers curiosity",
    }
    desc = labels.get(hook_type, hook_type)
    return f"Hook: Use a {desc} hook. This is a hard requirement."


def build_audience_instruction(target_audience: str | None) -> str:
    if not target_audience:
        return "Audience: General learners on TikTok."
    profiles = {
        "gen_z": "Gen Z (18-26) — use relatable language, trending references, fast pacing. They search TikTok before Google.",
        "millennials": "Millennials (27-42) — value practical tips, career/finance relevance, slightly longer format OK.",
        "professionals": "Working professionals — efficient, skip the fluff, focus on actionable ROI-driven insights.",
        "students": "Students (high school/college) — exam-focused, study hacks, memorization tricks, relatable school humor.",
        "educators": "Teachers & educators — pedagogical depth, classroom-applicable, can handle more complexity.",
        "parents": "Parents — child development focus, practical and reassuring tone, time-efficient tips.",
        "senior": "Adults 55+ — clear pacing, larger conceptual steps, avoid slang, respect their experience.",
    }
    desc = profiles.get(target_audience, f"{target_audience} audience")
    return f"Target audience: {desc}"


def build_keyword_instruction(keywords: list[str] | None) -> str:
    if not keywords:
        return "SEO: Naturally include the topic name for search discoverability."
    kw_str = ", ".join(keywords)
    return f"SEO Keywords: Naturally weave these keywords into title, caption, and content: {kw_str}. Front-load the primary keyword."


def build_series_instruction(series_name: str | None, series_part: int | None) -> str:
    if not series_name:
        return ""
    part_str = f" (Part {series_part})" if series_part else ""
    return f'Series: This is part of the series "{series_name}"{part_str}. Reference the series name in the title or caption. Build on what came before and tease what\'s next.'


def build_duration_instruction(video_duration: int | None) -> str:
    if not video_duration:
        return "Duration: Choose optimal length — 15-34s for quick tips, 60-180s for deep explainers."
    return f"Duration: Target EXACTLY {video_duration} seconds. Structure segment durations to hit this total."


def build_loop_instruction(loop_type: str | None) -> str:
    if not loop_type:
        return "Loop: Choose the best loop type (story, visual, or audio) for this topic."
    descriptions = {
        "story": "Story loop — end on a cliffhanger or statement completed by the opening line",
        "visual": "Visual loop — final frame seamlessly transitions back to the opening frame",
        "audio": "Audio loop — last sentence leads naturally into the first without a break",
    }
    desc = descriptions.get(loop_type, loop_type)
    return f"Loop: Use a {desc}. This is a hard requirement."


def render_prompt(template: str, variables: dict) -> str:
    """Render a prompt template with variables."""
    result = template
    for key, value in variables.items():
        result = result.replace(f"{{{key}}}", str(value))
    return result
