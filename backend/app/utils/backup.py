"""Database backup and export utilities."""
import os
import shutil
import json
from datetime import datetime
from pathlib import Path
from sqlalchemy.orm import Session
from app.models.user import Profile
from app.models.session import PracticeSession
from app.models.achievement import Achievement, UserAchievement


class BackupManager:
    """Handles database backups and data exports."""

    def __init__(self, db_path: str = None):
        if db_path is None:
            # Default to the standard database location
            self.db_path = Path(__file__).parent.parent.parent / "data" / "typing.db"
        else:
            self.db_path = Path(db_path)

        self.backup_dir = self.db_path.parent / "backups"
        self.backup_dir.mkdir(exist_ok=True)

    def create_backup(self) -> str:
        """
        Create a backup copy of the database.
        Returns the path to the backup file.
        """
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_filename = f"typing_backup_{timestamp}.db"
        backup_path = self.backup_dir / backup_filename

        # Copy database file
        shutil.copy2(self.db_path, backup_path)

        # Clean old backups (keep last 10)
        self._cleanup_old_backups(keep=10)

        return str(backup_path)

    def _cleanup_old_backups(self, keep: int = 10):
        """Remove old backups, keeping only the most recent ones."""
        backups = sorted(
            self.backup_dir.glob("typing_backup_*.db"),
            key=lambda p: p.stat().st_mtime,
            reverse=True
        )

        # Remove old backups
        for old_backup in backups[keep:]:
            old_backup.unlink()

    def export_profile_data(self, db: Session, profile_id: int) -> dict:
        """
        Export all data for a specific profile as JSON.
        Useful for data portability and analysis.
        """
        profile = db.query(Profile).filter(Profile.id == profile_id).first()
        if not profile:
            raise ValueError(f"Profile {profile_id} not found")

        # Get all sessions
        sessions = db.query(PracticeSession).filter(
            PracticeSession.profile_id == profile_id
        ).all()

        # Get unlocked achievements
        user_achievements = db.query(UserAchievement).filter(
            UserAchievement.profile_id == profile_id
        ).all()

        # Build export data
        export_data = {
            'export_date': datetime.utcnow().isoformat(),
            'profile': {
                'id': profile.id,
                'name': profile.name,
                'created_at': profile.created_at.isoformat() if profile.created_at else None,
                'current_level': profile.current_level,
                'total_practice_time': profile.total_practice_time,
                'streak_days': profile.streak_days,
                'last_practice_date': profile.last_practice_date.isoformat() if profile.last_practice_date else None,
            },
            'sessions': [
                {
                    'id': session.id,
                    'session_type': session.session_type,
                    'started_at': session.started_at.isoformat() if session.started_at else None,
                    'completed_at': session.completed_at.isoformat() if session.completed_at else None,
                    'duration_seconds': session.duration_seconds,
                    'total_characters': session.total_characters,
                    'correct_characters': session.correct_characters,
                    'incorrect_characters': session.incorrect_characters,
                    'wpm': session.wpm,
                    'accuracy': session.accuracy,
                    'keystroke_data': session.keystroke_list,
                    'error_analysis': session.errors_dict,
                }
                for session in sessions
            ],
            'achievements': [
                {
                    'code': ua.achievement.code,
                    'name': ua.achievement.name,
                    'unlocked_at': ua.unlocked_at.isoformat() if ua.unlocked_at else None,
                }
                for ua in user_achievements
            ],
            'statistics': {
                'total_sessions': len(sessions),
                'completed_sessions': sum(1 for s in sessions if s.completed_at),
                'best_wpm': max((s.wpm for s in sessions if s.wpm), default=0),
                'best_accuracy': max((s.accuracy for s in sessions if s.accuracy), default=0),
                'total_characters_typed': sum(s.total_characters for s in sessions),
                'achievements_unlocked': len(user_achievements),
            }
        }

        return export_data

    def export_profile_to_file(self, db: Session, profile_id: int, output_path: str = None) -> str:
        """
        Export profile data to a JSON file.
        Returns the path to the exported file.
        """
        export_data = self.export_profile_data(db, profile_id)

        if output_path is None:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            profile_name = export_data['profile']['name'].replace(' ', '_')
            filename = f"{profile_name}_export_{timestamp}.json"
            output_path = self.backup_dir / filename

        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)

        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(export_data, f, indent=2, ensure_ascii=False)

        return str(output_path)

    def get_backup_info(self) -> list:
        """Get information about available backups."""
        backups = sorted(
            self.backup_dir.glob("typing_backup_*.db"),
            key=lambda p: p.stat().st_mtime,
            reverse=True
        )

        return [
            {
                'filename': backup.name,
                'path': str(backup),
                'size_bytes': backup.stat().st_size,
                'created_at': datetime.fromtimestamp(backup.stat().st_mtime).isoformat(),
            }
            for backup in backups
        ]


def auto_backup_on_startup(db_path: str = None):
    """
    Convenience function to create an automatic backup on app startup.
    Call this from main.py init.
    """
    try:
        manager = BackupManager(db_path)
        backup_path = manager.create_backup()
        print(f"✅ Auto-backup created: {backup_path}")
        return backup_path
    except Exception as e:
        print(f"⚠️ Auto-backup failed: {e}")
        return None
