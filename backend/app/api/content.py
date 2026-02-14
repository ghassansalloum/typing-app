"""Content delivery endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
import json
import random
import os
from app.database import get_db
from app.services.drill_generator import DrillGenerator

router = APIRouter()

# Load content files
CONTENT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    'data',
    'content'
)


def load_content_file(filename: str):
    """Load a JSON content file."""
    filepath = os.path.join(CONTENT_DIR, filename)
    try:
        with open(filepath, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return []


# Load all content at startup
QUOTES = load_content_file('quotes.json')
FACTS = load_content_file('facts.json')
BOOKS = load_content_file('books.json')


# ==================== Pydantic Schemas ====================

class ContentResponse(BaseModel):
    text: str
    source: str
    difficulty: int
    content_type: str


class DrillRequest(BaseModel):
    profile_id: int
    length: int = 200


class DrillResponse(BaseModel):
    text: str
    focus_areas: list
    difficulty_level: str
    drill_type: str
    target_patterns: dict


# ==================== Endpoints ====================

@router.get("/random", response_model=ContentResponse)
async def get_random_content(
    difficulty: Optional[int] = None,
    content_type: Optional[str] = None
):
    """Get random practice content (quote, fact, or book excerpt)."""
    # Combine all content
    all_content = []

    if content_type is None or content_type == 'quote':
        all_content.extend([{**item, 'content_type': 'quote'} for item in QUOTES])
    if content_type is None or content_type == 'fact':
        all_content.extend([{**item, 'content_type': 'fact'} for item in FACTS])
    if content_type is None or content_type == 'book':
        all_content.extend([{**item, 'content_type': 'book'} for item in BOOKS])

    if not all_content:
        raise HTTPException(status_code=404, detail="No content available")

    # Filter by difficulty if specified
    if difficulty is not None:
        filtered = [c for c in all_content if c.get('difficulty') == difficulty]
        if filtered:
            all_content = filtered

    # Select random item
    item = random.choice(all_content)

    return ContentResponse(
        text=item['text'],
        source=item['source'],
        difficulty=item.get('difficulty', 1),
        content_type=item.get('content_type', 'unknown')
    )


@router.post("/generate-drill", response_model=DrillResponse)
async def generate_drill(drill_request: DrillRequest, db: Session = Depends(get_db)):
    """Generate an adaptive drill based on user's error patterns."""
    generator = DrillGenerator(db)

    drill_data = generator.generate_adaptive_drill(
        profile_id=drill_request.profile_id,
        length=drill_request.length
    )

    return DrillResponse(**drill_data)


@router.get("/quotes")
async def get_quotes(difficulty: Optional[int] = None):
    """Get all quotes, optionally filtered by difficulty."""
    quotes = QUOTES
    if difficulty is not None:
        quotes = [q for q in quotes if q.get('difficulty') == difficulty]
    return quotes


@router.get("/facts")
async def get_facts(difficulty: Optional[int] = None):
    """Get all facts, optionally filtered by difficulty."""
    facts = FACTS
    if difficulty is not None:
        facts = [f for f in facts if f.get('difficulty') == difficulty]
    return facts


@router.get("/books")
async def get_books(difficulty: Optional[int] = None):
    """Get all book excerpts, optionally filtered by difficulty."""
    books = BOOKS
    if difficulty is not None:
        books = [b for b in books if b.get('difficulty') == difficulty]
    return books
