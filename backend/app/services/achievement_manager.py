"""Achievement Manager - Handles achievement unlocking and tracking."""
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from datetime import datetime
from app.models.achievement import Achievement, UserAchievement
from app.models.user import Profile
from app.models.session import PracticeSession


class AchievementManager:
    """Manage achievements and check for unlocks."""

    # Achievement definitions
    ACHIEVEMENTS = [
        # Speed achievements
        {
            'code': 'speed_20wpm',
            'name': '🚀 Getting Started',
            'description': 'Reach 20 WPM',
            'category': 'speed',
            'icon': '🚀',
            'xp_reward': 100,
            'criteria': {'type': 'wpm', 'threshold': 20}
        },
        {
            'code': 'speed_30wpm',
            'name': '⚡ Speed Demon',
            'description': 'Reach 30 WPM',
            'category': 'speed',
            'icon': '⚡',
            'xp_reward': 150,
            'criteria': {'type': 'wpm', 'threshold': 30}
        },
        {
            'code': 'speed_40wpm',
            'name': '🏆 Lightning Fingers',
            'description': 'Reach 40 WPM',
            'category': 'speed',
            'icon': '🏆',
            'xp_reward': 200,
            'criteria': {'type': 'wpm', 'threshold': 40}
        },
        {
            'code': 'speed_50wpm',
            'name': '🔥 Blazing Fast',
            'description': 'Reach 50 WPM',
            'category': 'speed',
            'icon': '🔥',
            'xp_reward': 300,
            'criteria': {'type': 'wpm', 'threshold': 50}
        },

        # Accuracy achievements
        {
            'code': 'accuracy_90',
            'name': '🎯 Accurate',
            'description': 'Reach 90% accuracy',
            'category': 'accuracy',
            'icon': '🎯',
            'xp_reward': 100,
            'criteria': {'type': 'accuracy', 'threshold': 90}
        },
        {
            'code': 'accuracy_95',
            'name': '💎 Precise',
            'description': 'Reach 95% accuracy',
            'category': 'accuracy',
            'icon': '💎',
            'xp_reward': 150,
            'criteria': {'type': 'accuracy', 'threshold': 95}
        },
        {
            'code': 'accuracy_98',
            'name': '🌟 Perfect',
            'description': 'Reach 98% accuracy',
            'category': 'accuracy',
            'icon': '🌟',
            'xp_reward': 250,
            'criteria': {'type': 'accuracy', 'threshold': 98}
        },

        # Consistency achievements
        {
            'code': 'streak_3',
            'name': '🔥 On Fire',
            'description': 'Practice for 3 days in a row',
            'category': 'consistency',
            'icon': '🔥',
            'xp_reward': 100,
            'criteria': {'type': 'streak', 'threshold': 3}
        },
        {
            'code': 'streak_7',
            'name': '🔥🔥 Hot Streak',
            'description': 'Practice for 7 days in a row',
            'category': 'consistency',
            'icon': '🔥🔥',
            'xp_reward': 200,
            'criteria': {'type': 'streak', 'threshold': 7}
        },
        {
            'code': 'streak_30',
            'name': '🔥🔥🔥 Unstoppable',
            'description': 'Practice for 30 days in a row',
            'category': 'consistency',
            'icon': '🔥🔥🔥',
            'xp_reward': 500,
            'criteria': {'type': 'streak', 'threshold': 30}
        },

        # Milestone achievements
        {
            'code': 'first_session',
            'name': '👣 First Steps',
            'description': 'Complete your first session',
            'category': 'milestone',
            'icon': '👣',
            'xp_reward': 50,
            'criteria': {'type': 'session_count', 'threshold': 1}
        },
        {
            'code': 'sessions_10',
            'name': '📚 Dedicated',
            'description': 'Complete 10 practice sessions',
            'category': 'milestone',
            'icon': '📚',
            'xp_reward': 150,
            'criteria': {'type': 'session_count', 'threshold': 10}
        },
        {
            'code': 'sessions_50',
            'name': '🎓 Expert',
            'description': 'Complete 50 practice sessions',
            'category': 'milestone',
            'icon': '🎓',
            'xp_reward': 300,
            'criteria': {'type': 'session_count', 'threshold': 50}
        },
        {
            'code': 'practice_time_1h',
            'name': '⏱️ Time Invested',
            'description': 'Practice for 1 hour total',
            'category': 'milestone',
            'icon': '⏱️',
            'xp_reward': 100,
            'criteria': {'type': 'practice_time', 'threshold': 3600}  # seconds
        },
    ]

    def __init__(self, db: Session):
        self.db = db

    def initialize_achievements(self):
        """Initialize all achievements in the database."""
        for ach_def in self.ACHIEVEMENTS:
            # Check if achievement already exists
            existing = self.db.query(Achievement).filter(
                Achievement.code == ach_def['code']
            ).first()

            if not existing:
                achievement = Achievement(
                    code=ach_def['code'],
                    name=ach_def['name'],
                    description=ach_def['description'],
                    category=ach_def['category'],
                    icon=ach_def['icon'],
                    xp_reward=ach_def['xp_reward']
                )
                achievement.criteria_dict = ach_def['criteria']
                self.db.add(achievement)

        self.db.commit()
        print(f"Initialized {len(self.ACHIEVEMENTS)} achievements")

    def check_achievements(self, profile_id: int) -> List[Dict[str, Any]]:
        """
        Check which achievements the user has unlocked.
        Returns list of newly unlocked achievements.
        """
        profile = self.db.query(Profile).filter(Profile.id == profile_id).first()
        if not profile:
            return []

        # Get user's current achievements
        unlocked_codes = set(
            ua.achievement.code
            for ua in self.db.query(UserAchievement)
            .filter(UserAchievement.profile_id == profile_id)
            .all()
        )

        newly_unlocked = []

        # Check each achievement
        for ach_def in self.ACHIEVEMENTS:
            if ach_def['code'] in unlocked_codes:
                continue  # Already unlocked

            # Check if criteria is met
            if self._check_criteria(profile, ach_def['criteria']):
                # Unlock achievement
                achievement = self.db.query(Achievement).filter(
                    Achievement.code == ach_def['code']
                ).first()

                if achievement:
                    user_achievement = UserAchievement(
                        profile_id=profile_id,
                        achievement_id=achievement.id,
                        seen=False
                    )
                    self.db.add(user_achievement)

                    # Award XP
                    profile.current_level = self._calculate_level(
                        profile,
                        achievement.xp_reward
                    )

                    newly_unlocked.append({
                        'code': achievement.code,
                        'name': achievement.name,
                        'description': achievement.description,
                        'icon': achievement.icon,
                        'xp_reward': achievement.xp_reward
                    })

        if newly_unlocked:
            self.db.commit()

        return newly_unlocked

    def _check_criteria(self, profile: Profile, criteria: Dict[str, Any]) -> bool:
        """Check if a specific achievement criteria is met."""
        criteria_type = criteria['type']
        threshold = criteria['threshold']

        if criteria_type == 'wpm':
            # Check best WPM from sessions
            from sqlalchemy import func
            best_wpm = self.db.query(func.max(PracticeSession.wpm)).filter(
                PracticeSession.profile_id == profile.id,
                PracticeSession.wpm.isnot(None)
            ).scalar()
            return best_wpm and best_wpm >= threshold

        elif criteria_type == 'accuracy':
            # Check best accuracy from sessions
            from sqlalchemy import func
            best_accuracy = self.db.query(func.max(PracticeSession.accuracy)).filter(
                PracticeSession.profile_id == profile.id,
                PracticeSession.accuracy.isnot(None)
            ).scalar()
            return best_accuracy and best_accuracy >= threshold

        elif criteria_type == 'streak':
            return profile.streak_days >= threshold

        elif criteria_type == 'session_count':
            session_count = self.db.query(PracticeSession).filter(
                PracticeSession.profile_id == profile.id,
                PracticeSession.completed_at.isnot(None)
            ).count()
            return session_count >= threshold

        elif criteria_type == 'practice_time':
            return profile.total_practice_time >= threshold

        return False

    def _calculate_level(self, profile: Profile, xp_earned: int) -> int:
        """
        Calculate new level based on XP earned.
        Simple level progression: Level 2 = 1000 XP, Level 3 = 2500 XP, etc.
        """
        # Level thresholds
        level_thresholds = {
            1: 0,
            2: 1000,
            3: 2500,
            4: 5000,
            5: 10000,
            6: 20000,
            7: 35000,
            8: 50000,
            9: 75000,
            10: 100000,
        }

        # Calculate total XP (this is simplified - ideally track XP separately)
        # For now, we'll just increment level if enough achievements unlocked
        achievement_count = self.db.query(UserAchievement).filter(
            UserAchievement.profile_id == profile.id
        ).count()

        # Simple progression: 1 level per 3 achievements
        new_level = 1 + (achievement_count // 3)
        return min(new_level, 10)  # Cap at level 10

    def get_unlocked_achievements(self, profile_id: int) -> List[Dict[str, Any]]:
        """Get all achievements unlocked by user."""
        user_achievements = self.db.query(UserAchievement).filter(
            UserAchievement.profile_id == profile_id
        ).all()

        return [
            {
                'code': ua.achievement.code,
                'name': ua.achievement.name,
                'description': ua.achievement.description,
                'icon': ua.achievement.icon,
                'unlocked_at': ua.unlocked_at,
                'seen': ua.seen
            }
            for ua in user_achievements
        ]
