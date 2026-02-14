#!/usr/bin/env python3
"""
Initialize achievements and check for all profiles.
Run this once to set up the achievement system.
"""
import sys
import os

# Add backend to path
backend_path = os.path.join(os.path.dirname(__file__), 'backend')
sys.path.insert(0, backend_path)

from app.database import SessionLocal
from app.models.user import Profile
from app.services.achievement_manager import AchievementManager

def main():
    print("="*60)
    print("Achievement Initialization Script")
    print("="*60)

    db = SessionLocal()
    try:
        # Initialize achievements
        print("\n1. Initializing achievements...")
        manager = AchievementManager(db)
        manager.initialize_achievements()
        print("   ✅ Achievements initialized")

        # Get all profiles
        profiles = db.query(Profile).all()
        print(f"\n2. Found {len(profiles)} profile(s)")

        # Check achievements for each profile
        for profile in profiles:
            print(f"\n3. Checking achievements for '{profile.name}' (ID: {profile.id})...")
            newly_unlocked = manager.check_achievements(profile.id)

            if newly_unlocked:
                print(f"   🏆 Unlocked {len(newly_unlocked)} achievement(s):")
                for ach in newly_unlocked:
                    print(f"      {ach['icon']} {ach['name']} - {ach['description']} (+{ach['xp_reward']} XP)")
            else:
                print(f"   No new achievements unlocked")

        print("\n" + "="*60)
        print("✅ Done! Achievements are now active.")
        print("="*60)

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return 1
    finally:
        db.close()

    return 0

if __name__ == "__main__":
    sys.exit(main())
