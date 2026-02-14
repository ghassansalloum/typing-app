"""Profile management endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime, date
from app.database import get_db
from app.models.user import Profile
from app.models.session import PracticeSession
from sqlalchemy import func

router = APIRouter()

# Pydantic schemas for request/response
class ProfileCreate(BaseModel):
    name: str

class ProfileUpdate(BaseModel):
    name: str

class ProfileSettings(BaseModel):
    theme: str = "light"
    show_keyboard: bool = True
    show_posture_reminders: bool = True
    posture_reminder_interval: int = 120  # seconds

class ProfileResponse(BaseModel):
    id: int
    name: str
    created_at: datetime
    current_level: int
    total_practice_time: int
    streak_days: int
    last_practice_date: Optional[date]

    class Config:
        from_attributes = True

class ProfileStats(BaseModel):
    total_sessions: int
    average_wpm: float
    average_accuracy: float
    best_wpm: float
    total_practice_time: int
    current_level: int
    streak_days: int


@router.get("", response_model=List[ProfileResponse])
async def list_profiles(db: Session = Depends(get_db)):
    """List all profiles."""
    profiles = db.query(Profile).all()
    return profiles


@router.post("", response_model=ProfileResponse)
async def create_profile(profile_data: ProfileCreate, db: Session = Depends(get_db)):
    """Create a new profile."""
    # Check if name already exists
    existing = db.query(Profile).filter(Profile.name == profile_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Profile name already exists")

    # Create new profile
    profile = Profile(name=profile_data.name)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/{profile_id}", response_model=ProfileResponse)
async def get_profile(profile_id: int, db: Session = Depends(get_db)):
    """Get profile by ID."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@router.put("/{profile_id}", response_model=ProfileResponse)
async def update_profile(profile_id: int, profile_data: ProfileUpdate, db: Session = Depends(get_db)):
    """Update profile name."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Check if new name already exists (for different profile)
    existing = db.query(Profile).filter(
        Profile.name == profile_data.name,
        Profile.id != profile_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Profile name already exists")

    profile.name = profile_data.name
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/{profile_id}/stats", response_model=ProfileStats)
async def get_profile_stats(profile_id: int, db: Session = Depends(get_db)):
    """Get detailed statistics for a profile."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Calculate statistics from sessions
    sessions = db.query(PracticeSession).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.completed_at.isnot(None)
    )

    total_sessions = sessions.count()

    if total_sessions > 0:
        avg_wpm = db.query(func.avg(PracticeSession.wpm)).filter(
            PracticeSession.profile_id == profile_id,
            PracticeSession.wpm.isnot(None)
        ).scalar() or 0.0

        avg_accuracy = db.query(func.avg(PracticeSession.accuracy)).filter(
            PracticeSession.profile_id == profile_id,
            PracticeSession.accuracy.isnot(None)
        ).scalar() or 0.0

        best_wpm = db.query(func.max(PracticeSession.wpm)).filter(
            PracticeSession.profile_id == profile_id,
            PracticeSession.wpm.isnot(None)
        ).scalar() or 0.0
    else:
        avg_wpm = 0.0
        avg_accuracy = 0.0
        best_wpm = 0.0

    return ProfileStats(
        total_sessions=total_sessions,
        average_wpm=round(avg_wpm, 2),
        average_accuracy=round(avg_accuracy, 2),
        best_wpm=round(best_wpm, 2),
        total_practice_time=profile.total_practice_time,
        current_level=profile.current_level,
        streak_days=profile.streak_days
    )


@router.delete("/{profile_id}")
async def delete_profile(profile_id: int, db: Session = Depends(get_db)):
    """Delete a profile."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    db.delete(profile)
    db.commit()
    return {"message": "Profile deleted successfully"}
