"""Robust JSON extraction from LLM responses."""

import json
import re
from typing import Union


def extract_json(text: str) -> Union[dict, list]:
    """
    Extract JSON from an LLM response.

    Handles common LLM quirks:
    - Markdown code blocks (```json ... ```)
    - Preamble/postamble text around the JSON
    - Extra whitespace
    """
    text = text.strip()

    # 1) Try direct parse (ideal case)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # 2) Strip markdown code fences
    fenced = re.search(r"```(?:json)?\s*\n?(.*?)```", text, re.DOTALL)
    if fenced:
        try:
            return json.loads(fenced.group(1).strip())
        except json.JSONDecodeError:
            pass

    # 3) Find the outermost JSON object or array
    for start_char, end_char in [("{", "}"), ("[", "]")]:
        start = text.find(start_char)
        if start == -1:
            continue
        # Walk backwards from end to find matching close
        end = text.rfind(end_char)
        if end > start:
            try:
                return json.loads(text[start : end + 1])
            except json.JSONDecodeError:
                continue

    raise ValueError(f"Could not extract valid JSON from LLM response: {text[:200]}")
