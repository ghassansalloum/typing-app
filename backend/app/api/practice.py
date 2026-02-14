"""Practice session management endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime
from app.database import get_db
from app.models.session import PracticeSession
from app.models.user import Profile

router = APIRouter()

# ==================== Pydantic Schemas ====================

class SessionStart(BaseModel):
    profile_id: int
    session_type: str = 'free_practice'  # 'drill' or 'free_practice'

class SessionUpdate(BaseModel):
    total_characters: Optional[int] = None
    correct_characters: Optional[int] = None
    incorrect_characters: Optional[int] = None

class SessionComplete(BaseModel):
    total_characters: int
    correct_characters: int
    incorrect_characters: int
    wpm: float
    accuracy: float
    duration_seconds: int
    keystroke_data: List[Dict[str, Any]]
    error_analysis: Dict[str, int]

class SessionResponse(BaseModel):
    id: int
    profile_id: int
    session_type: str
    started_at: datetime
    completed_at: Optional[datetime]
    duration_seconds: Optional[int]
    total_characters: int
    correct_characters: int
    incorrect_characters: int
    wpm: Optional[float]
    accuracy: Optional[float]

    class Config:
        from_attributes = True

# ==================== Endpoints ====================

@router.post("/start", response_model=SessionResponse)
async def start_session(session_data: SessionStart, db: Session = Depends(get_db)):
    """Start a new practice session."""
    # Verify profile exists
    profile = db.query(Profile).filter(Profile.id == session_data.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Create session
    session = PracticeSession(
        profile_id=session_data.profile_id,
        session_type=session_data.session_type,
        started_at=datetime.utcnow(),
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    return session


@router.put("/{session_id}/update", response_model=SessionResponse)
async def update_session(
    session_id: int,
    update_data: SessionUpdate,
    db: Session = Depends(get_db)
):
    """Update session progress (for periodic updates during typing)."""
    session = db.query(PracticeSession).filter(PracticeSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Update fields
    if update_data.total_characters is not None:
        session.total_characters = update_data.total_characters
    if update_data.correct_characters is not None:
        session.correct_characters = update_data.correct_characters
    if update_data.incorrect_characters is not None:
        session.incorrect_characters = update_data.incorrect_characters

    db.commit()
    db.refresh(session)

    return session


@router.post("/{session_id}/complete", response_model=SessionResponse)
async def complete_session(
    session_id: int,
    completion_data: SessionComplete,
    db: Session = Depends(get_db)
):
    """Complete a practice session with final statistics."""
    session = db.query(PracticeSession).filter(PracticeSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if session.completed_at:
        raise HTTPException(status_code=400, detail="Session already completed")

    # Update session with final data
    session.completed_at = datetime.utcnow()
    session.duration_seconds = completion_data.duration_seconds
    session.total_characters = completion_data.total_characters
    session.correct_characters = completion_data.correct_characters
    session.incorrect_characters = completion_data.incorrect_characters
    session.wpm = completion_data.wpm
    session.accuracy = completion_data.accuracy
    session.keystroke_list = completion_data.keystroke_data
    session.errors_dict = completion_data.error_analysis

    # Update profile stats
    profile = session.profile
    profile.total_practice_time += completion_data.duration_seconds

    # Update streak (if practiced today)
    from datetime import date, timedelta
    today = date.today()

    if profile.last_practice_date:
        days_since = (today - profile.last_practice_date).days
        if days_since == 0:
            # Already practiced today, no change
            pass
        elif days_since == 1:
            # Practiced yesterday, increment streak
            profile.streak_days += 1
        else:
            # Streak broken, reset
            profile.streak_days = 1
    else:
        # First practice session
        profile.streak_days = 1

    profile.last_practice_date = today

    # Analyze keystroke data and update error patterns
    from app.services.analytics_engine import AnalyticsEngine
    analytics = AnalyticsEngine(db)
    analytics.update_user_patterns(profile.id, completion_data.keystroke_data)

    # Check for achievement unlocks
    from app.services.achievement_manager import AchievementManager
    achievement_manager = AchievementManager(db)
    newly_unlocked = achievement_manager.check_achievements(profile.id)

    if newly_unlocked:
        print(f"🏆 User {profile.id} unlocked {len(newly_unlocked)} achievements!")

    db.commit()
    db.refresh(session)

    return session


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(session_id: int, db: Session = Depends(get_db)):
    """Get session by ID."""
    session = db.query(PracticeSession).filter(PracticeSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.get("", response_model=List[SessionResponse])
async def list_sessions(
    profile_id: Optional[int] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    """List practice sessions, optionally filtered by profile."""
    query = db.query(PracticeSession)

    if profile_id:
        query = query.filter(PracticeSession.profile_id == profile_id)

    sessions = query.order_by(PracticeSession.started_at.desc()).limit(limit).all()
    return sessions
