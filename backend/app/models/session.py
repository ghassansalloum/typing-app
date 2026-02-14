"""Practice session model."""
from sqlalchemy import Column, Integer, String, DateTime, Float, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
import json


class PracticeSession(Base):
    """Individual practice session record."""
    __tablename__ = "practice_sessions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    profile_id = Column(Integer, ForeignKey("profiles.id"), nullable=False, index=True)

    # Session metadata
    session_type = Column(String(50), nullable=False)  # 'drill', 'free_practice'
    started_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)

    # Performance metrics
    total_characters = Column(Integer, default=0)
    correct_characters = Column(Integer, default=0)
    incorrect_characters = Column(Integer, default=0)
    wpm = Column(Float, nullable=True)
    accuracy = Column(Float, nullable=True)

    # Detailed data stored as JSON
    keystroke_data = Column(Text, nullable=True)  # [{key, timestamp, correct}]
    error_analysis = Column(Text, nullable=True)  # {key: error_count}

    # Relationships
    profile = relationship("Profile", back_populates="sessions")

    @property
    def keystroke_list(self):
        """Parse keystroke data JSON to list."""
        if self.keystroke_data:
            return json.loads(self.keystroke_data)
        return []

    @keystroke_list.setter
    def keystroke_list(self, value):
        """Store list as JSON."""
        self.keystroke_data = json.dumps(value)

    @property
    def errors_dict(self):
        """Parse error analysis JSON to dict."""
        if self.error_analysis:
            return json.loads(self.error_analysis)
        return {}

    @errors_dict.setter
    def errors_dict(self, value):
        """Store dict as JSON."""
        self.error_analysis = json.dumps(value)

    def __repr__(self):
        return f"<PracticeSession(id={self.id}, profile_id={self.profile_id}, wpm={self.wpm}, accuracy={self.accuracy})>"
