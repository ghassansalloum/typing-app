"""Achievement models."""
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Boolean, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
import json


class Achievement(Base):
    """Achievement definition."""
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False, index=True)  # e.g., 'speed_20wpm'
    name = Column(String(100), nullable=False)  # e.g., '🚀 Speed Demon'
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)  # 'speed', 'accuracy', 'consistency', 'milestone'

    # Criteria stored as JSON
    criteria = Column(Text, nullable=False)  # {'type': 'wpm', 'threshold': 20}

    # Display
    icon = Column(String(10), default='🏆')
    xp_reward = Column(Integer, default=100)

    # Relationships
    user_achievements = relationship("UserAchievement", back_populates="achievement")

    @property
    def criteria_dict(self):
        """Parse criteria JSON to dict."""
        return json.loads(self.criteria)

    @criteria_dict.setter
    def criteria_dict(self, value):
        """Store dict as JSON."""
        self.criteria = json.dumps(value)

    def __repr__(self):
        return f"<Achievement(code='{self.code}', name='{self.name}')>"


class UserAchievement(Base):
    """User's unlocked achievements."""
    __tablename__ = "user_achievements"
    __table_args__ = (
        UniqueConstraint('profile_id', 'achievement_id', name='_profile_achievement_uc'),
    )

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    profile_id = Column(Integer, ForeignKey("profiles.id"), nullable=False, index=True)
    achievement_id = Column(Integer, ForeignKey("achievements.id"), nullable=False, index=True)
    unlocked_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    seen = Column(Boolean, default=False)  # Has user seen the celebration?

    # Relationships
    profile = relationship("Profile", back_populates="achievements")
    achievement = relationship("Achievement", back_populates="user_achievements")

    def __repr__(self):
        return f"<UserAchievement(profile_id={self.profile_id}, achievement_id={self.achievement_id})>"


class ContentItem(Base):
    """Practice text content."""
    __tablename__ = "content_items"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    content_type = Column(String(50), nullable=False, index=True)  # 'quote', 'fact', 'book'
    text = Column(Text, nullable=False)
    source = Column(String(200), nullable=True)  # Author, book name, etc.
    difficulty = Column(Integer, default=1)  # 1-5 difficulty level
    min_level = Column(Integer, default=1)  # Minimum user level to access

    def __repr__(self):
        return f"<ContentItem(id={self.id}, type='{self.content_type}', difficulty={self.difficulty})>"


class DrillPattern(Base):
    """User-specific error patterns for adaptive drills."""
    __tablename__ = "drill_patterns"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    profile_id = Column(Integer, ForeignKey("profiles.id"), nullable=False, index=True)
    pattern = Column(String(10), nullable=False)  # Single key or bigram like 'th'
    error_count = Column(Integer, default=0)
    total_count = Column(Integer, default=0)
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @property
    def error_rate(self):
        """Calculate error rate."""
        if self.total_count == 0:
            return 0.0
        return self.error_count / self.total_count

    def __repr__(self):
        return f"<DrillPattern(profile_id={self.profile_id}, pattern='{self.pattern}', error_rate={self.error_rate:.2%})>"
