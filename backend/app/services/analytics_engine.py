"""Analytics Engine for error pattern analysis."""
from typing import Dict, List, Any
from collections import defaultdict
from sqlalchemy.orm import Session
from app.models.session import PracticeSession
from app.models.achievement import DrillPattern
from datetime import datetime


class AnalyticsEngine:
    """Analyze typing patterns and generate insights."""

    def __init__(self, db: Session):
        self.db = db

    def analyze_session(self, keystroke_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze a single session's keystroke data.

        Returns:
            Dict with error statistics and patterns
        """
        if not keystroke_data:
            return {
                'key_stats': {},
                'bigram_stats': {},
                'problem_words': [],
                'recommendations': []
            }

        # 1. Single key error rates
        key_stats = self._analyze_single_keys(keystroke_data)

        # 2. Bigram analysis (two-key combinations)
        bigram_stats = self._analyze_bigrams(keystroke_data)

        # 3. Problem words identification
        problem_words = self._identify_problem_words(keystroke_data)

        # 4. Generate recommendations
        recommendations = self._generate_recommendations(key_stats, bigram_stats)

        return {
            'key_stats': key_stats,
            'bigram_stats': bigram_stats,
            'problem_words': problem_words,
            'recommendations': recommendations
        }

    def _analyze_single_keys(self, keystroke_data: List[Dict[str, Any]]) -> Dict[str, Dict[str, float]]:
        """Analyze error rates for individual keys."""
        key_counts = defaultdict(lambda: {'total': 0, 'errors': 0})

        for keystroke in keystroke_data:
            key = keystroke.get('expected', '')
            is_correct = keystroke.get('correct', True)

            if key:
                key_counts[key]['total'] += 1
                if not is_correct:
                    key_counts[key]['errors'] += 1

        # Calculate error rates
        key_stats = {}
        for key, counts in key_counts.items():
            total = counts['total']
            errors = counts['errors']
            error_rate = errors / total if total > 0 else 0

            key_stats[key] = {
                'total_attempts': total,
                'errors': errors,
                'error_rate': round(error_rate, 4),
                'accuracy': round(1 - error_rate, 4)
            }

        return key_stats

    def _analyze_bigrams(self, keystroke_data: List[Dict[str, Any]]) -> Dict[str, Dict[str, float]]:
        """Analyze error rates for two-key combinations."""
        bigram_counts = defaultdict(lambda: {'total': 0, 'errors': 0})

        for i in range(len(keystroke_data) - 1):
            current = keystroke_data[i]
            next_key = keystroke_data[i + 1]

            key1 = current.get('expected', '')
            key2 = next_key.get('expected', '')
            is_correct = next_key.get('correct', True)

            if key1 and key2:
                bigram = f"{key1}{key2}"
                bigram_counts[bigram]['total'] += 1
                if not is_correct:
                    bigram_counts[bigram]['errors'] += 1

        # Calculate error rates for bigrams with significant attempts
        bigram_stats = {}
        for bigram, counts in bigram_counts.items():
            total = counts['total']
            errors = counts['errors']

            # Only include bigrams with at least 3 attempts
            if total >= 3:
                error_rate = errors / total if total > 0 else 0
                bigram_stats[bigram] = {
                    'total_attempts': total,
                    'errors': errors,
                    'error_rate': round(error_rate, 4)
                }

        return bigram_stats

    def _identify_problem_words(self, keystroke_data: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Identify words that had errors."""
        problem_words = []
        current_word = []
        word_had_error = False

        for keystroke in keystroke_data:
            key = keystroke.get('key', '')
            expected = keystroke.get('expected', '')
            is_correct = keystroke.get('correct', True)

            if expected == ' ':
                # End of word
                if word_had_error and current_word:
                    word_text = ''.join(current_word)
                    problem_words.append({
                        'word': word_text,
                        'length': len(word_text)
                    })
                current_word = []
                word_had_error = False
            else:
                current_word.append(expected)
                if not is_correct:
                    word_had_error = True

        # Handle last word
        if word_had_error and current_word:
            word_text = ''.join(current_word)
            problem_words.append({
                'word': word_text,
                'length': len(word_text)
            })

        return problem_words

    def _generate_recommendations(
        self,
        key_stats: Dict[str, Dict[str, float]],
        bigram_stats: Dict[str, Dict[str, float]]
    ) -> List[Dict[str, str]]:
        """Generate practice recommendations based on error patterns."""
        recommendations = []

        # Find keys with high error rates (>20%)
        problem_keys = [
            (key, stats['error_rate'])
            for key, stats in key_stats.items()
            if stats['error_rate'] > 0.2 and stats['total_attempts'] >= 5
        ]

        # Sort by error rate
        problem_keys.sort(key=lambda x: x[1], reverse=True)

        # Recommend practicing top problem keys
        for key, error_rate in problem_keys[:5]:
            recommendations.append({
                'type': 'key_practice',
                'target': key,
                'reason': f"High error rate: {error_rate*100:.1f}%",
                'priority': 'high' if error_rate > 0.3 else 'medium'
            })

        # Find problematic bigrams
        problem_bigrams = [
            (bigram, stats['error_rate'])
            for bigram, stats in bigram_stats.items()
            if stats['error_rate'] > 0.3
        ]

        problem_bigrams.sort(key=lambda x: x[1], reverse=True)

        for bigram, error_rate in problem_bigrams[:3]:
            recommendations.append({
                'type': 'bigram_practice',
                'target': bigram,
                'reason': f"Difficult key combination: {error_rate*100:.1f}% error rate",
                'priority': 'medium'
            })

        return recommendations

    def update_user_patterns(self, profile_id: int, keystroke_data: List[Dict[str, Any]]):
        """Update user's error patterns in database for adaptive drills."""
        analysis = self.analyze_session(keystroke_data)

        # Update single key patterns
        for key, stats in analysis['key_stats'].items():
            pattern = self.db.query(DrillPattern).filter(
                DrillPattern.profile_id == profile_id,
                DrillPattern.pattern == key
            ).first()

            if pattern:
                # Update existing pattern
                pattern.error_count += stats['errors']
                pattern.total_count += stats['total_attempts']
                pattern.last_updated = datetime.utcnow()
            else:
                # Create new pattern
                pattern = DrillPattern(
                    profile_id=profile_id,
                    pattern=key,
                    error_count=stats['errors'],
                    total_count=stats['total_attempts']
                )
                self.db.add(pattern)

        # Update bigram patterns
        for bigram, stats in analysis['bigram_stats'].items():
            pattern = self.db.query(DrillPattern).filter(
                DrillPattern.profile_id == profile_id,
                DrillPattern.pattern == bigram
            ).first()

            if pattern:
                pattern.error_count += stats['errors']
                pattern.total_count += stats['total_attempts']
                pattern.last_updated = datetime.utcnow()
            else:
                pattern = DrillPattern(
                    profile_id=profile_id,
                    pattern=bigram,
                    error_count=stats['errors'],
                    total_count=stats['total_attempts']
                )
                self.db.add(pattern)

        self.db.commit()

    def get_top_error_patterns(self, profile_id: int, limit: int = 10) -> List[Dict[str, Any]]:
        """Get user's top error patterns for adaptive drill generation."""
        patterns = self.db.query(DrillPattern).filter(
            DrillPattern.profile_id == profile_id,
            DrillPattern.total_count >= 5  # Minimum attempts for significance
        ).all()

        # Calculate error rates and sort
        pattern_data = [
            {
                'pattern': p.pattern,
                'error_rate': p.error_rate,
                'error_count': p.error_count,
                'total_count': p.total_count,
                'is_bigram': len(p.pattern) == 2
            }
            for p in patterns
        ]

        # Sort by error rate
        pattern_data.sort(key=lambda x: x['error_rate'], reverse=True)

        return pattern_data[:limit]
