#!/usr/bin/env python3
"""
Profile management utility script.
List and delete profiles from the command line.
"""
import sys
import os

backend_path = os.path.join(os.path.dirname(__file__), 'backend')
sys.path.insert(0, backend_path)

from app.database import SessionLocal
from app.models.user import Profile
from app.models.session import PracticeSession
from app.models.achievement import UserAchievement

def list_profiles():
    """List all profiles."""
    db = SessionLocal()
    try:
        profiles = db.query(Profile).all()

        print("\n" + "="*70)
        print("ALL PROFILES")
        print("="*70)

        if not profiles:
            print("No profiles found.")
            return

        for profile in profiles:
            session_count = db.query(PracticeSession).filter(
                PracticeSession.profile_id == profile.id,
                PracticeSession.completed_at.isnot(None)
            ).count()

            print(f"\nID: {profile.id}")
            print(f"Name: {profile.name}")
            print(f"Level: {profile.current_level}")
            print(f"Streak: {profile.streak_days} days")
            print(f"Sessions: {session_count}")
            print(f"Practice Time: {profile.total_practice_time}s")
            print("-" * 70)

    finally:
        db.close()

def delete_profile(profile_id):
    """Delete a profile and all associated data."""
    db = SessionLocal()
    try:
        profile = db.query(Profile).filter(Profile.id == profile_id).first()

        if not profile:
            print(f"❌ Profile {profile_id} not found!")
            return False

        profile_name = profile.name

        # Count what will be deleted
        sessions = db.query(PracticeSession).filter(
            PracticeSession.profile_id == profile_id
        ).count()
        achievements = db.query(UserAchievement).filter(
            UserAchievement.profile_id == profile_id
        ).count()

        print(f"\n⚠️  WARNING: About to delete profile '{profile_name}' (ID: {profile_id})")
        print(f"    This will also delete:")
        print(f"    - {sessions} practice sessions")
        print(f"    - {achievements} unlocked achievements")

        confirm = input("\nType 'yes' to confirm deletion: ")

        if confirm.lower() != 'yes':
            print("❌ Deletion cancelled.")
            return False

        # Delete associated data first (foreign key constraints)
        db.query(PracticeSession).filter(
            PracticeSession.profile_id == profile_id
        ).delete()

        db.query(UserAchievement).filter(
            UserAchievement.profile_id == profile_id
        ).delete()

        # Delete profile
        db.delete(profile)
        db.commit()

        print(f"✅ Profile '{profile_name}' deleted successfully!")
        return True

    except Exception as e:
        db.rollback()
        print(f"❌ Error deleting profile: {e}")
        return False

    finally:
        db.close()

def main():
    if len(sys.argv) < 2:
        print("Usage:")
        print("  python manage_profiles.py list              - List all profiles")
        print("  python manage_profiles.py delete <id>       - Delete profile by ID")
        print("\nExample:")
        print("  python manage_profiles.py list")
        print("  python manage_profiles.py delete 2")
        return 1

    command = sys.argv[1].lower()

    if command == 'list':
        list_profiles()
    elif command == 'delete':
        if len(sys.argv) < 3:
            print("❌ Please specify profile ID to delete")
            print("Usage: python manage_profiles.py delete <id>")
            return 1

        try:
            profile_id = int(sys.argv[2])
            delete_profile(profile_id)
        except ValueError:
            print("❌ Profile ID must be a number")
            return 1
    else:
        print(f"❌ Unknown command: {command}")
        print("Use 'list' or 'delete'")
        return 1

    return 0

if __name__ == "__main__":
    sys.exit(main())
