"""Analytics endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, date
from app.database import get_db
from app.models.session import PracticeSession
from app.models.user import Profile

router = APIRouter()

# ==================== Endpoints ====================

@router.get("/overview")
async def get_overview(profile_id: int, db: Session = Depends(get_db)):
    """Get overview statistics for a profile."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Total sessions
    total_sessions = db.query(PracticeSession).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.completed_at.isnot(None)
    ).count()

    # Get best WPM
    best_wpm = db.query(func.max(PracticeSession.wpm)).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.wpm.isnot(None)
    ).scalar() or 0

    # Get average WPM
    avg_wpm = db.query(func.avg(PracticeSession.wpm)).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.wpm.isnot(None)
    ).scalar() or 0

    # Get best accuracy
    best_accuracy = db.query(func.max(PracticeSession.accuracy)).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.accuracy.isnot(None)
    ).scalar() or 0

    # Get average accuracy
    avg_accuracy = db.query(func.avg(PracticeSession.accuracy)).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.accuracy.isnot(None)
    ).scalar() or 0

    # Recent sessions (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_sessions = db.query(PracticeSession).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.completed_at >= seven_days_ago,
        PracticeSession.completed_at.isnot(None)
    ).count()

    return {
        "total_sessions": total_sessions,
        "total_practice_time": profile.total_practice_time,
        "best_wpm": round(best_wpm, 1) if best_wpm else 0,
        "avg_wpm": round(avg_wpm, 1) if avg_wpm else 0,
        "best_accuracy": round(best_accuracy, 1) if best_accuracy else 0,
        "avg_accuracy": round(avg_accuracy, 1) if avg_accuracy else 0,
        "current_level": profile.current_level,
        "streak_days": profile.streak_days,
        "recent_sessions": recent_sessions
    }


@router.get("/progress")
async def get_progress(profile_id: int, days: int = 30, db: Session = Depends(get_db)):
    """Get progress data over time (for charts)."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Get sessions from last N days
    start_date = datetime.utcnow() - timedelta(days=days)
    sessions = db.query(PracticeSession).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.completed_at >= start_date,
        PracticeSession.completed_at.isnot(None)
    ).order_by(PracticeSession.completed_at).all()

    # Group by date and calculate averages
    daily_stats = {}
    for session in sessions:
        session_date = session.completed_at.date().isoformat()

        if session_date not in daily_stats:
            daily_stats[session_date] = {
                'date': session_date,
                'wpm_values': [],
                'accuracy_values': [],
                'session_count': 0
            }

        if session.wpm:
            daily_stats[session_date]['wpm_values'].append(session.wpm)
        if session.accuracy:
            daily_stats[session_date]['accuracy_values'].append(session.accuracy)
        daily_stats[session_date]['session_count'] += 1

    # Calculate daily averages
    progress_data = []
    for date_str, stats in sorted(daily_stats.items()):
        avg_wpm = sum(stats['wpm_values']) / len(stats['wpm_values']) if stats['wpm_values'] else 0
        avg_accuracy = sum(stats['accuracy_values']) / len(stats['accuracy_values']) if stats['accuracy_values'] else 0

        progress_data.append({
            'date': date_str,
            'avg_wpm': round(avg_wpm, 1),
            'avg_accuracy': round(avg_accuracy, 1),
            'session_count': stats['session_count']
        })

    return {
        'days': days,
        'data': progress_data
    }


@router.get("/error-patterns")
async def get_error_patterns(profile_id: int, db: Session = Depends(get_db)):
    """Get error patterns and problem keys for a profile."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Get recent sessions with error data
    recent_sessions = db.query(PracticeSession).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.completed_at.isnot(None)
    ).order_by(desc(PracticeSession.completed_at)).limit(10).all()

    # Aggregate error patterns
    error_totals = {}
    total_errors = 0

    for session in recent_sessions:
        if session.errors_dict:
            for key, count in session.errors_dict.items():
                error_totals[key] = error_totals.get(key, 0) + count
                total_errors += count

    # Sort by error count and get top 10
    top_errors = sorted(
        error_totals.items(),
        key=lambda x: x[1],
        reverse=True
    )[:10]

    # Convert to list of dicts with percentages
    error_patterns = [
        {
            'key': key,
            'error_count': count,
            'percentage': round((count / total_errors * 100), 1) if total_errors > 0 else 0
        }
        for key, count in top_errors
    ]

    # Generate recommendations
    recommendations = []
    if error_patterns:
        top_3_keys = [ep['key'] for ep in error_patterns[:3]]
        recommendations.append(f"Focus on practicing: {', '.join(top_3_keys)}")
        recommendations.append("Try the adaptive drill mode to target your problem areas")

        if any(ep['key'] in 'asdfjkl;' for ep in error_patterns[:5]):
            recommendations.append("Review home row positioning for better accuracy")

    return {
        'error_patterns': error_patterns,
        'total_errors': total_errors,
        'sessions_analyzed': len(recent_sessions),
        'recommendations': recommendations
    }


@router.get("/recent-sessions")
async def get_recent_sessions(
    profile_id: int,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """Get recent practice sessions with details."""
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    sessions = db.query(PracticeSession).filter(
        PracticeSession.profile_id == profile_id,
        PracticeSession.completed_at.isnot(None)
    ).order_by(desc(PracticeSession.completed_at)).limit(limit).all()

    return [
        {
            'id': session.id,
            'session_type': session.session_type,
            'completed_at': session.completed_at.isoformat() if session.completed_at else None,
            'duration_seconds': session.duration_seconds,
            'wpm': round(session.wpm, 1) if session.wpm else 0,
            'accuracy': round(session.accuracy, 1) if session.accuracy else 0,
            'total_characters': session.total_characters,
            'correct_characters': session.correct_characters,
            'incorrect_characters': session.incorrect_characters
        }
        for session in sessions
    ]
