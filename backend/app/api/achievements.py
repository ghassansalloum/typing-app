"""Achievement endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from datetime import datetime
from app.database import get_db
from app.services.achievement_manager import AchievementManager

router = APIRouter()

# ==================== Pydantic Schemas ====================

class AchievementResponse(BaseModel):
    code: str
    name: str
    description: str
    icon: str
    category: str
    xp_reward: int

class UserAchievementResponse(BaseModel):
    code: str
    name: str
    description: str
    icon: str
    unlocked_at: datetime
    seen: bool

class CheckAchievementsRequest(BaseModel):
    profile_id: int

class CheckAchievementsResponse(BaseModel):
    newly_unlocked: List[dict]
    total_achievements: int

# ==================== Endpoints ====================

@router.get("", response_model=List[AchievementResponse])
async def list_achievements(db: Session = Depends(get_db)):
    """List all available achievements."""
    manager = AchievementManager(db)

    # Return achievement definitions
    return [
        {
            'code': ach['code'],
            'name': ach['name'],
            'description': ach['description'],
            'icon': ach['icon'],
            'category': ach['category'],
            'xp_reward': ach['xp_reward']
        }
        for ach in manager.ACHIEVEMENTS
    ]


@router.get("/unlocked", response_model=List[UserAchievementResponse])
async def get_unlocked_achievements(profile_id: int, db: Session = Depends(get_db)):
    """Get achievements unlocked by a specific profile."""
    manager = AchievementManager(db)
    unlocked = manager.get_unlocked_achievements(profile_id)
    return unlocked


@router.post("/check", response_model=CheckAchievementsResponse)
async def check_achievements(
    request: CheckAchievementsRequest,
    db: Session = Depends(get_db)
):
    """Check if user has unlocked any new achievements."""
    manager = AchievementManager(db)

    # Check for new achievements
    newly_unlocked = manager.check_achievements(request.profile_id)

    # Get total count
    all_unlocked = manager.get_unlocked_achievements(request.profile_id)

    return CheckAchievementsResponse(
        newly_unlocked=newly_unlocked,
        total_achievements=len(all_unlocked)
    )


@router.post("/initialize")
async def initialize_achievements(db: Session = Depends(get_db)):
    """Initialize all achievements in the database (admin endpoint)."""
    manager = AchievementManager(db)
    manager.initialize_achievements()
    return {"message": "Achievements initialized successfully"}
