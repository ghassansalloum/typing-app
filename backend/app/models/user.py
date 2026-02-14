"""User profile model."""
from sqlalchemy import Column, Integer, String, DateTime, Date, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
import json


class Profile(Base):
    """User profile for typing practice."""
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Progress tracking
    current_level = Column(Integer, default=1)
    total_practice_time = Column(Integer, default=0)  # seconds
    streak_days = Column(Integer, default=0)
    last_practice_date = Column(Date, nullable=True)

    # Settings stored as JSON
    settings = Column(Text, default='{}')

    # Relationships
    sessions = relationship("PracticeSession", back_populates="profile", cascade="all, delete-orphan")
    achievements = relationship("UserAchievement", back_populates="profile", cascade="all, delete-orphan")

    @property
    def settings_dict(self):
        """Parse settings JSON to dict."""
        if self.settings:
            return json.loads(self.settings)
        return {}

    @settings_dict.setter
    def settings_dict(self, value):
        """Store dict as JSON."""
        self.settings = json.dumps(value)

    def __repr__(self):
        return f"<Profile(id={self.id}, name='{self.name}', level={self.current_level})>"
