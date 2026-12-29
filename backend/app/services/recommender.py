"""Intent-aware, zero-cost task-to-tool recommendation engine.

Evaluates the entire curated AI tool catalog dynamically (no fixed shortlist):
1. Normalizes user task and constraints and detects domain intents across all 16 categories.
2. Detects pricing, privacy/local, and accessibility signals.
3. Scores every tool on intent alignment, keywords, capabilities, best-for, pricing, and web usability.
4. Selects 2–3 complementary tools (avoiding redundant duplicates) plus up to 3 alternatives.
5. Generates explainable reasons, personalized prompts, usage steps, and manual-handoff workflows.
"""

from __future__ import annotations

import re

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do",
    "for", "from", "get", "help", "how", "i", "in", "into", "is", "it",
    "make", "me", "my", "need", "of", "on", "or", "our", "should", "some",
    "that", "the", "this", "to", "use", "using", "want", "with", "would",
    "you", "your", "best", "good", "great", "tool", "tools", "ai", "please",
    "create", "build", "give", "find", "looking", "really", "very", "just",
}

SYNONYM_MAP = {
    "videos": "video",
    "promotional": "promo",
    "promotion": "promo",
    "commercials": "commercial",
    "ads": "ad",
    "advert": "ad",
    "advertisement": "ad",
    "advertising": "ad",
    "presentations": "presentation",
    "slides": "slide",
    "decks": "deck",
    "pitchdeck": "pitch",
    "powerpoint": "ppt",
    "images": "image",
    "pictures": "image",
    "photos": "photo",
    "logos": "logo",
    "icons": "icon",
    "illustrations": "illustration",
    "posters": "poster",
    "flyers": "flyer",
    "thumbnails": "thumbnail",
    "websites": "website",
    "webpages": "website",
    "site": "website",
    "sites": "website",
    "apps": "app",
    "application": "app",
    "coding": "code",
    "programming": "code",
    "developing": "developer",
    "development": "developer",
    "debugging": "debug",
    "bugs": "bug",
    "podcasts": "podcast",
    "voiceovers": "voiceover",
    "voices": "voice",
    "narrations": "narration",
    "songs": "song",
    "jingles": "jingle",
    "transcripts": "transcript",
    "transcribing": "transcribe",
    "transcription": "transcribe",
    "subtitles": "subtitle",
    "captions": "caption",
    "translating": "translate",
    "translation": "translate",
    "translations": "translate",
    "articles": "article",
    "blogs": "blog",
    "essays": "essay",
    "emails": "email",
    "newsletters": "newsletter",
    "documents": "document",
    "pdfs": "pdf",
    "papers": "paper",
    "studies": "study",
    "studying": "study",
    "exams": "exam",
    "flashcards": "flashcard",
    "quizzes": "quiz",
    "spreadsheets": "spreadsheet",
    "charts": "chart",
    "graphs": "graph",
    "analyzing": "analyze",
    "analyse": "analyze",
    "analytics": "analysis",
    "visualizing": "visualization",
    "visualisation": "visualization",
    "automating": "automate",
    "automation": "automate",
    "workflows": "workflow",
    "campaigns": "campaign",
    "reels": "reel",
    "animations": "animation",
    "animated": "animation",
    "models": "model",
    "editing": "edit",
    "editor": "edit",
    "designing": "design",
    "writing": "write",
    "researching": "research",
    "learning": "learn",
    "business": "business",
    "businesses": "business",
    "startup": "business",
    "company": "business",
}

# Rich domain intent map covering all 16 AI Nova categories.
INTENT_RULES: dict[str, dict] = {
    "AI Video Generation & Editing": {
        "terms": {
            "video", "promo", "commercial", "reel", "shorts", "tiktok", "youtube",
            "film", "b-roll", "avatar", "spokesperson", "explainer", "footage",
            "clip", "storyboard", "keyframe", "vfx", "text-to-video", "image-to-video",
        },
        "phrases": ["promotional video", "video editing", "video generation", "product video", "social video", "talking head", "promo video"],
        "role": "Video Creation & Editing",
        "handoff": "Export your finished clip or storyboard frames and move to the next step for audio, captions, or publishing.",
    },
    "AI Audio, Music & Voice": {
        "terms": {
            "audio", "voice", "voiceover", "narration", "tts", "music", "song",
            "jingle", "soundtrack", "instrumental", "beat", "lyrics", "sound", "dubbing",
        },
        "phrases": ["voice over", "text to speech", "background music", "sound effect", "podcast intro", "ai voice"],
        "role": "Voiceover & Audio",
        "handoff": "Download the generated MP3/WAV track and import it manually onto the timeline of your video editor or slides.",
    },
    "AI Transcription & Translation": {
        "terms": {
            "transcribe", "transcript", "subtitle", "caption", "srt", "vtt",
            "translate", "localize", "localization", "multilingual", "interview",
            "recording", "meeting", "minutes", "dictation",
        },
        "phrases": ["speech to text", "meeting notes", "audio to text", "translate document", "translate pdf", "video captions"],
        "role": "Transcription & Translation",
        "handoff": "Export the cleaned transcript (TXT/SRT/DOCX) and paste it into your research, editing, or video tool.",
    },
    "AI Image Generation & Editing": {
        "terms": {
            "image", "photo", "illustration", "art", "poster", "flyer", "banner",
            "thumbnail", "logo", "icon", "svg", "vector", "upscale", "sharpen",
            "retouch", "blurry", "background", "text-to-image", "mockup",
        },
        "phrases": ["image generation", "photo editing", "logo design", "remove background", "image enhancement", "brand graphic", "product photo"],
        "role": "Visuals & Image Editing",
        "handoff": "Download your PNG/SVG visual and drop it manually into your design, presentation, website, or video project.",
    },
    "AI Design & UI/UX": {
        "terms": {
            "design", "ui", "ux", "wireframe", "prototype", "figma", "layout",
            "interface", "flowchart", "diagram", "mindmap", "mockup", "framer",
            "system", "component",
        },
        "phrases": ["user flow", "design system", "ui ux", "mind map", "landing page design", "web design", "app design"],
        "role": "UI/UX & Visual Design",
        "handoff": "Export assets, copy spacing tokens, or share the wireframe link before implementing code or publishing.",
    },
    "AI Presentations & Documents": {
        "terms": {
            "presentation", "ppt", "slide", "deck", "pitch", "keynote", "proposal",
            "one-pager", "infographic", "brochure", "resume", "cv", "document",
        },
        "phrases": ["pitch deck", "slide deck", "pdf to ppt", "academic presentation", "business presentation", "presentation design"],
        "role": "Presentation & Deck Design",
        "handoff": "Paste your polished outline or visuals into your chosen template, verify every number, and export PDF/PPTX.",
    },
    "AI Website & App Builders": {
        "terms": {
            "website", "webapp", "builder", "saas", "portfolio", "landing",
            "no-code", "nocode", "mvp", "prototype", "frontend", "web",
        },
        "phrases": ["landing page", "web app", "app builder", "build a website", "no-code app", "portfolio site", "saas app"],
        "role": "Website & App Building",
        "handoff": "Preview desktop and mobile layouts, then export or inspect generated code before deploying.",
    },
    "AI Coding & Development": {
        "terms": {
            "code", "developer", "debug", "bug", "refactor", "api", "python",
            "javascript", "typescript", "react", "fastapi", "java", "sql", "sqlite",
            "git", "ide", "vscode", "editor", "cli", "terminal", "algorithm", "backend", "test",
        },
        "phrases": ["unit test", "code review", "software engineering", "fix bug", "write code", "full stack", "full-stack"],
        "role": "Coding & Engineering",
        "handoff": "Review diffs carefully, run automated checks/tests locally, and verify before pushing changes.",
    },
    "AI Writing & Content": {
        "terms": {
            "write", "edit", "rewrite", "proofread", "grammar", "paraphrase",
            "essay", "blog", "article", "caption", "copy", "copywriting", "script",
            "email", "content", "headline", "story", "readme", "tone",
        },
        "phrases": ["blog post", "ad copy", "content creation", "social media post", "product description", "email copy", "seo blog"],
        "role": "Writing & Copywriting",
        "handoff": "Copy the finalized draft or script and bring it manually into your design, video, or publishing platform.",
    },
    "AI Marketing & Business": {
        "terms": {
            "marketing", "business", "promo", "ad", "campaign", "brand", "branding",
            "seo", "crm", "leads", "newsletter", "ecommerce", "growth",
            "social", "instagram", "linkedin", "conversion", "outreach", "launch",
        },
        "phrases": ["small business", "marketing campaign", "email marketing", "social media", "brand strategy", "paid ads", "product launch", "sales funnel", "sales outreach"],
        "role": "Marketing & Promotion",
        "handoff": "Take your campaign copy, audience hook, and offer details into your video, design, or email tool.",
    },
    "AI Data Analysis & Visualization": {
        "terms": {
            "data", "csv", "excel", "spreadsheet", "chart", "graph", "analyze",
            "analysis", "stats", "statistics", "sales", "dashboard", "visualization",
            "pandas", "regression", "table", "kpi", "map", "dataset", "report",
        },
        "phrases": ["data analysis", "data visualization", "csv file", "excel data", "sales data", "interactive chart"],
        "role": "Data Analysis & Charts",
        "handoff": "Spot-check calculated totals, then export clean charts or PNG/CSV outputs into your presentation or report.",
    },
    "AI Research & Knowledge": {
        "terms": {
            "research", "search", "citation", "cite", "source", "paper", "thesis",
            "literature", "journal", "evidence", "scientific", "fact", "verify",
            "pdf", "notebook", "summary", "summarize", "competitor", "compare",
            "huggingface", "knowledge", "peer", "reviewed",
        },
        "phrases": ["literature review", "fact check", "research paper", "academic research", "market research", "source grounded", "peer reviewed"],
        "role": "Research & Knowledge",
        "handoff": "Verify cited primary sources, then copy distilled insights or citations into your writing or slide tool.",
    },
    "AI Education & Learning": {
        "terms": {
            "study", "exam", "learn", "tutor", "student", "teacher", "lecture",
            "syllabus", "flashcard", "quiz", "homework", "revision", "course", "memorize",
        },
        "phrases": ["study guide", "exam prep", "learn a language", "learn spanish", "learn french", "learn german", "learn japanese", "lesson plan", "active recall", "practice test"],
        "role": "Learning & Study Prep",
        "handoff": "Use your structured notes or Q&A inside flashcards, quizzes, or self-testing sessions.",
    },
    "AI Automation & Productivity": {
        "terms": {
            "automate", "workflow", "zapier", "make", "n8n", "notion", "slack",
            "gmail", "sheets", "webhook", "integration", "trigger", "schedule",
            "pipeline", "workspace", "kanban", "calendar", "tasks", "agent",
            "productivity", "organize",
        },
        "phrases": ["workflow automation", "no-code automation", "task tracker", "content calendar", "ai agent", "project management"],
        "role": "Automation & Productivity",
        "handoff": "Test triggers with sample data first before activating live connections across your accounts.",
    },
    "AI 3D & Animation": {
        "terms": {
            "3d", "mesh", "animation", "blender", "spline", "meshy", "tripo",
            "glb", "fbx", "obj", "render", "rigging", "texture", "ar", "vr", "webgl",
        },
        "phrases": ["3d model", "3d animation", "text to 3d", "image to 3d", "product render", "interactive 3d"],
        "role": "3D & Animation",
        "handoff": "Export GLB/OBJ/FBX assets and refine lighting, topology, or motion inside Blender, Spline, or your web app.",
    },
    "AI Chatbots & Assistants": {
        "terms": {
            "chatbot", "assistant", "chat", "brainstorm", "idea", "explain",
            "plan", "strategy", "reasoning", "math", "logic", "qa", "ollama",
            "deepseek", "chatgpt", "claude", "gemini", "grok", "mistral",
        },
        "phrases": ["ai assistant", "general purpose", "local llm", "offline ai", "private ai"],
        "role": "AI Assistant & Planning",
        "handoff": "Copy your refined plan, script, or brief directly into the specialized creation tool for the next stage.",
    },
}

# Complementary cross-domain boosts so real multi-stage goals get diverse tool stacks.
COMPLEMENTARY_INTENTS: list[tuple[set[str], list[str]]] = [
    ({"promo", "commercial", "ad", "business", "marketing", "product"}, ["AI Video Generation & Editing", "AI Marketing & Business", "AI Audio, Music & Voice"]),
    ({"podcast"}, ["AI Transcription & Translation", "AI Video Generation & Editing", "AI Audio, Music & Voice"]),
    ({"exam", "study", "lecture"}, ["AI Research & Knowledge", "AI Education & Learning"]),
    ({"website", "portfolio", "saas", "landing"}, ["AI Website & App Builders", "AI Design & UI/UX"]),
    ({"csv", "excel", "data"}, ["AI Data Analysis & Visualization", "AI Presentations & Documents"]),
]


def _normalize_token(token: str) -> str:
    return SYNONYM_MAP.get(token, token)


def _tokenize(text: str) -> set[str]:
    raw = re.findall(r"[a-z0-9+#-]+", text.lower())
    result: set[str] = set()
    for tok in raw:
        if len(tok) <= 1 or tok in STOP_WORDS:
            continue
        norm = _normalize_token(tok)
        if len(norm) > 1 and norm not in STOP_WORDS:
            result.add(norm)
        result.add(tok)
    return result


def _contains_term(text: str, term: str) -> bool:
    pattern = r"(?<![a-z0-9])" + re.escape(term) + r"(?![a-z0-9])"
    return bool(re.search(pattern, text))


def _detect_signals(task: str, constraints: str) -> dict:
    combined = f"{task} {constraints}".lower()
    raw_tokens = set(re.findall(r"[a-z0-9+#-]+", combined))
    task_tokens = _tokenize(task)
    constraint_tokens = _tokenize(constraints)
    all_tokens = task_tokens | constraint_tokens

    free_terms = {"free", "budget", "zero", "cheap", "student", "gratis", "no-cost"}
    paid_terms = {"paid", "enterprise", "commercial", "pro", "premium", "subscription"}
    local_terms = {"offline", "local", "private", "privacy", "confidential", "self-host", "selfhost", "opensource"}
    cli_terms = {"cli", "terminal", "command-line", "desktop", "python", "self-host", "offline", "local", "blender"}

    free_requested = bool(
        (raw_tokens & free_terms)
        or "₹0" in combined
        or "$0" in combined
        or "zero cost" in combined
        or "no cost" in combined
        or "free tier" in combined
    )
    paid_ok = bool(raw_tokens & paid_terms) and not free_requested
    local_requested = bool((raw_tokens & local_terms) or "open source" in combined or "no api" in combined)
    cli_or_desktop_ok = local_requested or bool(raw_tokens & cli_terms)

    intent_scores: dict[str, int] = {}
    for category, cfg in INTENT_RULES.items():
        score = 0
        for phrase in cfg["phrases"]:
            if _contains_term(combined, phrase):
                score += 18
        for term in cfg["terms"]:
            if term in all_tokens:
                score += 9
        if score > 0:
            intent_scores[category] = score

    # Suppress accidental cross-domain noise when primary intent is already strong
    if "AI Transcription & Translation" in intent_scores and "translate" in all_tokens and "learn" not in all_tokens:
        intent_scores.pop("AI Education & Learning", None)

    if "AI Data Analysis & Visualization" in intent_scores and "data" in all_tokens and "marketing" not in all_tokens and "crm" not in all_tokens:
        intent_scores.pop("AI Marketing & Business", None)

    # Suppress image-gen bleed on pure music/audio tasks
    if "AI Audio, Music & Voice" in intent_scores and not (
        all_tokens & {"image", "photo", "logo", "poster", "thumbnail", "art", "illustration"}
    ):
        intent_scores.pop("AI Image Generation & Editing", None)

    # Add complementary intents ONLY when primary intent is already clearly triggered.
    if "AI Video Generation & Editing" in intent_scores and any(
        t in all_tokens for t in {"promo", "commercial", "ad", "business", "marketing", "product"}
    ):
        intent_scores["AI Audio, Music & Voice"] = max(intent_scores.get("AI Audio, Music & Voice", 0), 10)
        intent_scores["AI Marketing & Business"] = max(intent_scores.get("AI Marketing & Business", 0), 11)

    if "AI Data Analysis & Visualization" in intent_scores and "presentation" in all_tokens:
        intent_scores["AI Presentations & Documents"] = max(intent_scores.get("AI Presentations & Documents", 0), 12)

    if "AI Education & Learning" in intent_scores and any(t in all_tokens for t in {"pdf", "lecture", "note", "notes"}):
        intent_scores["AI Research & Knowledge"] = max(intent_scores.get("AI Research & Knowledge", 0), 12)

    ordered_intents = [
        cat for cat, _ in sorted(intent_scores.items(), key=lambda pair: (-pair[1], pair[0]))
    ]

    return {
        "combined": combined,
        "task_tokens": task_tokens,
        "constraint_tokens": constraint_tokens,
        "all_tokens": all_tokens,
        "free_requested": free_requested,
        "paid_ok": paid_ok,
        "local_requested": local_requested,
        "cli_or_desktop_ok": cli_or_desktop_ok,
        "intent_scores": intent_scores,
        "ordered_intents": ordered_intents,
    }


def _score_tool(tool: dict, signals: dict, prefer_local: bool) -> tuple[int, list[str], str]:
    score = 0
    reasons: list[str] = []
    combined = signals["combined"]
    task_tokens = signals["task_tokens"]
    all_tokens = signals["all_tokens"]
    intent_scores: dict[str, int] = signals["intent_scores"]

    primary_cat = tool.get("category", "")
    secondary_cats = tool.get("secondary_categories", [])
    subcategory = tool.get("subcategory", "")
    matched_intent = ""

    # 1. Domain / intent alignment (biggest signal so relevant specialists beat generic chatbots)
    if primary_cat in intent_scores:
        score += 24 + min(intent_scores[primary_cat], 28)
        matched_intent = primary_cat
        reasons.append(f"Specializes in {primary_cat}")
    else:
        best_sec = max((intent_scores[c] for c in secondary_cats if c in intent_scores), default=0)
        if best_sec > 0:
            score += 12 + min(best_sec // 2, 16)
            matched_intent = next(c for c in secondary_cats if c in intent_scores)
            reasons.append(f"Supports {matched_intent}")

    # 2. Keyword & phrase matching
    matched_kw: list[str] = []
    for kw_raw in sorted({k.lower() for k in tool.get("keywords", [])}):
        if " " in kw_raw:
            if _contains_term(combined, kw_raw):
                matched_kw.append(kw_raw)
                score += 20
        elif kw_raw in all_tokens or _normalize_token(kw_raw) in all_tokens:
            matched_kw.append(kw_raw)
            score += 12

    if matched_kw:
        shown = ", ".join(matched_kw[:4])
        reasons.append(f"Matches task terms ({shown})")

    # 3. Direct tool name mention bonus
    name_lower = tool.get("name", "").lower()
    if len(name_lower) >= 3 and _contains_term(combined, name_lower):
        score += 25
        reasons.insert(0, f"Explicitly mentions {tool['name']}")

    # 4. Capability / best_for / subcategory overlap
    best_for_text = " ".join(tool.get("best_for", [])).lower()
    bf_hits = sorted(t for t in task_tokens if len(t) > 2 and _contains_term(best_for_text, t))
    if bf_hits:
        score += min(len(bf_hits) * 7, 21)

    sub_text = f"{subcategory} {' '.join(tool.get('strengths', []))}".lower()
    sub_hits = sorted(t for t in task_tokens if len(t) > 3 and _contains_term(sub_text, t))
    if sub_hits:
        score += min(len(sub_hits) * 4, 12)

    # 5. Pricing fit
    pricing = tool.get("pricing_model", "")
    has_free = bool(tool.get("has_free_tier", False))
    if signals["free_requested"]:
        if pricing in {"Free", "Free & Open Source"}:
            score += 18
            reasons.append(f"{pricing} — fits a strict zero-budget goal")
        elif has_free:
            score += 6
        else:
            score -= 24
    elif signals["paid_ok"]:
        if pricing == "Paid":
            score += 6
    else:
        if pricing in {"Free", "Free & Open Source"}:
            score += 6
        elif pricing == "Paid":
            score -= 6

    # 6. Local / offline / privacy fit (only boost strongly when tool also has domain/keyword relevance!)
    domain_relevance = score
    runs_locally = bool(tool.get("runs_locally", False))
    if (prefer_local or signals["local_requested"]) and runs_locally:
        if domain_relevance >= 10:
            score += 36
            reasons.append("Runs locally for privacy and zero cloud API fees")
        elif primary_cat == "AI Chatbots & Assistants":
            score += 18
            reasons.append("Runs locally for private offline assistance")
        else:
            score += 4
    elif prefer_local and pricing == "Free & Open Source" and domain_relevance >= 10:
        score += 14

    # 7. Accessibility: avoid pushing CLI/no-web-UI tools unless local/CLI requested
    has_web_ui = bool(tool.get("has_web_interface", True))
    if not has_web_ui and not (prefer_local or signals["cli_or_desktop_ok"]):
        score -= 18

    # 8. Small fallback bonus ONLY when no domain-specific intent matched at all
    if not intent_scores and primary_cat == "AI Chatbots & Assistants":
        score += 10
        if not reasons:
            reasons.append("Strong general-purpose assistant for broad tasks")

    # De-duplicate and keep concise top reasons
    unique_reasons: list[str] = []
    for r in reasons:
        if r not in unique_reasons:
            unique_reasons.append(r)

    if not has_web_ui:
        unique_reasons.append("Note: no hosted web app (requires local install)")

    if not unique_reasons:
        unique_reasons.append(f"Relevant {pricing.lower()} option in {primary_cat}")

    return score, unique_reasons[:3], matched_intent or primary_cat


def recommend_tools(
    tools: list[dict],
    task: str,
    constraints: str = "",
    prefer_local: bool = False,
    no_signup_only: bool = False,
) -> tuple[list[dict], list[dict], list[str], list[dict]]:
    """Return (top_recommendations, workflow_steps, detected_intents, alternatives)."""
    if not tools:
        return [], [], [], []

    candidates = tools
    if no_signup_only:
        filtered = [t for t in tools if not t.get("requires_signup", False)]
        if filtered:
            candidates = filtered

    signals = _detect_signals(task, constraints)
    ordered_intents: list[str] = signals["ordered_intents"]

    scored: list[tuple[int, dict, list[str], str]] = []
    for tool in candidates:
        score, reasons, matched_intent = _score_tool(tool, signals, prefer_local)
        scored.append((score, tool, reasons, matched_intent))

    scored.sort(key=lambda item: (-item[0], item[1]["name"]))

    # Select up to 3 complementary tools (avoiding near-duplicate subcategories when possible).
    chosen: list[tuple[int, dict, list[str], str]] = []
    chosen_slugs: set[str] = set()
    used_categories: set[str] = set()
    used_subcategories: set[str] = set()

    # Pass 1: for each detected intent, prefer a PRIMARY-category specialist over a secondary match.
    target_intents = ordered_intents[:3]
    for intent in target_intents:
        best_for_intent = None
        # First look for primary-category specialists
        for item in scored:
            tool = item[1]
            if tool["slug"] in chosen_slugs:
                continue
            if tool["category"] == intent and item[0] >= 12:
                best_for_intent = item
                break
        # Fallback to secondary category if no primary specialist matched well
        if not best_for_intent:
            for item in scored:
                tool = item[1]
                if tool["slug"] in chosen_slugs:
                    continue
                if intent in tool.get("secondary_categories", []) and item[0] >= 12:
                    best_for_intent = item
                    break
        if best_for_intent and len(chosen) < 3:
            chosen.append(best_for_intent)
            chosen_slugs.add(best_for_intent[1]["slug"])
            used_categories.add(best_for_intent[1]["category"])
            used_subcategories.add(best_for_intent[1].get("subcategory", ""))

    # Pass 2: fill remaining slots up to 3 preferring matching intents & distinct subcategories.
    for item in scored:
        if len(chosen) >= 3:
            break
        tool = item[1]
        if tool["slug"] in chosen_slugs:
            continue
        sub = tool.get("subcategory", "")
        if sub and sub in used_subcategories and len(scored) > 6:
            continue
        if ordered_intents and tool["category"] not in ordered_intents and item[0] < scored[0][0] - 18:
            continue
        if tool["category"] in used_categories and item[0] < scored[0][0] - 12:
            continue
        chosen.append(item)
        chosen_slugs.add(tool["slug"])
        used_categories.add(tool["category"])
        used_subcategories.add(sub)

    # Pass 3: absolute safety fill so users always receive 2–3 choices if catalog permits.
    for item in scored:
        if len(chosen) >= min(3, len(scored)):
            break
        if item[1]["slug"] not in chosen_slugs:
            chosen.append(item)
            chosen_slugs.add(item[1]["slug"])

    # Keep chosen sorted by descending score for clear #1 / #2 / #3 ranking.
    chosen.sort(key=lambda item: (-item[0], item[1]["name"]))

    # Select up to 3 alternatives NOT in the top 3 for comparison / exploration.
    alternatives: list[dict] = []
    for item in scored:
        if len(alternatives) >= 3:
            break
        if item[1]["slug"] not in chosen_slugs and item[0] > 0:
            alternatives.append(item[1])

    max_score = max((item[0] for item in chosen), default=1)
    max_score = max(max_score, 1)

    default_constraint = (
        "Prioritize free tiers or open-source options and verify current limits."
        if not signals["paid_ok"]
        else "Balance quality, speed, and transparent pricing."
    )
    clean_constraints = constraints.strip() or default_constraint

    recommendations: list[dict] = []
    for raw_score, tool, reasons, matched_intent in chosen:
        strength_factor = min(1.0, max(0.0, raw_score) / 48)
        relative = max(0.0, raw_score) / max_score
        normalized = round(max(30, min(97, (relative * 0.60 + strength_factor * 0.40) * 97)))
        role_cfg = INTENT_RULES.get(matched_intent, {})
        role_label = role_cfg.get("role") or tool.get("subcategory") or tool["category"]
        prompt = tool["prompt_template"].format(
            task=task.strip(),
            constraints=clean_constraints,
        )
        recommendations.append(
            {
                "tool": tool,
                "match_score": normalized,
                "role_label": role_label,
                "why_suitable": ". ".join(reasons) + ".",
                "personalized_prompt": prompt,
                "steps": tool.get("usage_steps", []),
            }
        )

    # Order workflow logically (Research/Plan/Audio -> Design/Draft/Build -> Video/Final Delivery)
    stage_order = {
        "AI Research & Knowledge": 1,
        "AI Transcription & Translation": 1,
        "AI Data Analysis & Visualization": 1,
        "AI Chatbots & Assistants": 2,
        "AI Writing & Content": 2,
        "AI Marketing & Business": 2,
        "AI Audio, Music & Voice": 3,
        "AI Image Generation & Editing": 3,
        "AI Design & UI/UX": 3,
        "AI 3D & Animation": 3,
        "AI Website & App Builders": 4,
        "AI Coding & Development": 4,
        "AI Presentations & Documents": 4,
        "AI Video Generation & Editing": 5,
        "AI Education & Learning": 5,
        "AI Automation & Productivity": 6,
    }
    ordered_for_wf = sorted(
        recommendations,
        key=lambda rec: stage_order.get(rec["tool"]["category"], 3),
    )

    workflow: list[dict] = []
    if len(ordered_for_wf) >= 2:
        for idx, rec in enumerate(ordered_for_wf):
            tool = rec["tool"]
            rule = INTENT_RULES.get(tool["category"], {})
            role_title = rule.get("role") or rec["role_label"]
            handoff_note = rule.get(
                "handoff",
                "Manually copy or export the output from this step into the next tool.",
            )
            if idx == 0:
                action = f"Start here to handle {tool.get('subcategory', tool['category']).lower()}. {handoff_note}"
            elif idx == len(ordered_for_wf) - 1:
                prev_name = ordered_for_wf[idx - 1]["tool"]["name"]
                action = f"Final step (manual handoff): bring your output from {prev_name} into {tool['name']} to finish, review, and export."
            else:
                prev_name = ordered_for_wf[idx - 1]["tool"]["name"]
                action = f"Bring your output from {prev_name} here manually. {handoff_note}"

            workflow.append(
                {
                    "step_number": idx + 1,
                    "tool_name": tool["name"],
                    "tool_slug": tool["slug"],
                    "role": f"{role_title} · {tool['category']}",
                    "action": action,
                }
            )

    detected_labels = [
        INTENT_RULES[c]["role"] for c in ordered_intents[:3] if c in INTENT_RULES
    ]
    return recommendations, workflow, detected_labels, alternatives
