"""Adaptive Drill Generator for personalized typing practice."""
import random
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.services.analytics_engine import AnalyticsEngine


class DrillGenerator:
    """Generate adaptive typing drills based on user error patterns."""

    def __init__(self, db: Session):
        self.db = db
        self.analytics = AnalyticsEngine(db)

        # Word dictionary organized by patterns
        self.word_dictionary = self._build_word_dictionary()

        # Sentence templates for natural text generation
        self.sentence_templates = [
            "{word1} {word2} {word3}.",
            "The {word1} {word2} {word3}.",
            "{word1} and {word2} {word3}.",
            "I {word1} the {word2} {word3}.",
            "A {word1} {word2} is {word3}.",
        ]

    def _build_word_dictionary(self) -> Dict[str, List[str]]:
        """Build dictionary of words containing specific patterns."""
        # Age-appropriate word list for 12-year-olds
        words = [
            # Common words
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her",
            "was", "one", "our", "out", "day", "get", "has", "him", "his", "how",
            "man", "new", "now", "old", "see", "two", "way", "who", "boy", "did",
            "its", "let", "put", "say", "she", "too", "use",

            # Action words
            "run", "jump", "play", "read", "write", "think", "learn", "teach",
            "laugh", "smile", "dance", "sing", "draw", "paint", "create", "build",
            "explore", "discover", "imagine", "wonder", "question", "answer",

            # Description words
            "big", "small", "fast", "slow", "happy", "sad", "bright", "dark",
            "loud", "quiet", "hot", "cold", "young", "strong", "weak", "brave",
            "kind", "smart", "funny", "silly", "cool", "awesome", "amazing",

            # Things
            "book", "game", "music", "art", "science", "math", "history", "story",
            "friend", "family", "school", "home", "park", "library", "computer",
            "phone", "bike", "ball", "team", "club", "class", "teacher", "student",

            # Nature
            "tree", "flower", "grass", "cloud", "rain", "sun", "moon", "star",
            "ocean", "mountain", "river", "forest", "animal", "bird", "fish",

            # Time
            "today", "tomorrow", "yesterday", "morning", "evening", "night",
            "week", "month", "year", "time", "hour", "minute", "second",
        ]

        # Organize words by patterns they contain
        pattern_dict = {}

        for word in words:
            # Add word to single character patterns
            for char in set(word):
                if char not in pattern_dict:
                    pattern_dict[char] = []
                pattern_dict[char].append(word)

            # Add word to bigram patterns
            for i in range(len(word) - 1):
                bigram = word[i:i+2]
                if bigram not in pattern_dict:
                    pattern_dict[bigram] = []
                pattern_dict[bigram].append(word)

        return pattern_dict

    def generate_adaptive_drill(self, profile_id: int, length: int = 200) -> Dict[str, Any]:
        """
        Generate an adaptive drill based on user's error patterns.

        Args:
            profile_id: User profile ID
            length: Target length in characters (approximate)

        Returns:
            Dict with drill text and metadata
        """
        # Get user's top error patterns
        error_patterns = self.analytics.get_top_error_patterns(profile_id, limit=10)

        if not error_patterns:
            # No error data yet, return general practice text
            return self._generate_general_drill(length)

        # Weight patterns: 70% problem areas, 30% reinforcement
        problem_patterns = [p for p in error_patterns if p['error_rate'] > 0.2]
        reinforcement_patterns = [p for p in error_patterns if p['error_rate'] <= 0.2]

        # Select patterns to focus on
        num_problem = min(5, len(problem_patterns))
        num_reinforcement = min(3, len(reinforcement_patterns))

        focus_patterns = (
            problem_patterns[:num_problem] +
            reinforcement_patterns[:num_reinforcement]
        )

        if not focus_patterns:
            return self._generate_general_drill(length)

        # Generate text using words with these patterns
        drill_text = self._compose_natural_text(focus_patterns, length)

        return {
            'text': drill_text,
            'focus_areas': [p['pattern'] for p in focus_patterns],
            'difficulty_level': self._calculate_difficulty(focus_patterns),
            'drill_type': 'adaptive',
            'target_patterns': {
                p['pattern']: f"{p['error_rate']*100:.1f}% error rate"
                for p in focus_patterns
            }
        }

    def _compose_natural_text(self, focus_patterns: List[Dict[str, Any]], target_length: int) -> str:
        """Compose natural-feeling sentences using words with target patterns."""
        sentences = []
        current_length = 0

        # Extract pattern strings
        patterns = [p['pattern'] for p in focus_patterns]

        # Generate sentences until we reach target length
        attempts = 0
        max_attempts = 100

        while current_length < target_length and attempts < max_attempts:
            attempts += 1

            # Select a random sentence template
            template = random.choice(self.sentence_templates)

            # Count how many words needed
            num_words = template.count('{word')

            # Select words containing our focus patterns
            selected_words = []
            for _ in range(num_words):
                word = self._select_word_with_pattern(patterns)
                if word:
                    selected_words.append(word)

            # Fill template if we have enough words
            if len(selected_words) == num_words:
                sentence = template.format(**{
                    f'word{i+1}': word
                    for i, word in enumerate(selected_words)
                })
                sentences.append(sentence)
                current_length += len(sentence) + 1  # +1 for space

        # Join sentences
        drill_text = ' '.join(sentences)

        # Trim to approximate target length
        if len(drill_text) > target_length:
            # Find last sentence boundary before target
            cutoff = drill_text[:target_length].rfind('.')
            if cutoff > target_length * 0.8:  # At least 80% of target
                drill_text = drill_text[:cutoff + 1]

        return drill_text

    def _select_word_with_pattern(self, patterns: List[str]) -> str:
        """Select a random word containing one of the target patterns."""
        # Shuffle patterns for variety
        shuffled_patterns = patterns.copy()
        random.shuffle(shuffled_patterns)

        for pattern in shuffled_patterns:
            if pattern in self.word_dictionary:
                words = self.word_dictionary[pattern]
                if words:
                    return random.choice(words)

        # Fallback: return a random common word
        common_words = ["the", "and", "for", "are", "but", "you", "can", "get"]
        return random.choice(common_words)

    def _generate_general_drill(self, length: int) -> Dict[str, Any]:
        """Generate a general practice drill (no specific focus)."""
        # Use common words and phrases
        sentences = [
            "The quick brown fox jumps over the lazy dog.",
            "Practice makes perfect when you type every day.",
            "Learning to type well is a useful skill.",
            "Keep your fingers on the home row keys.",
            "Type with steady rhythm and good posture.",
            "Focus on accuracy first, then speed will come.",
        ]

        # Repeat sentences to reach target length
        drill_text = ""
        while len(drill_text) < length:
            sentence = random.choice(sentences)
            drill_text += sentence + " "

        # Trim to target length
        drill_text = drill_text[:length].strip()

        # Find last complete sentence
        last_period = drill_text.rfind('.')
        if last_period > length * 0.8:
            drill_text = drill_text[:last_period + 1]

        return {
            'text': drill_text,
            'focus_areas': [],
            'difficulty_level': 'beginner',
            'drill_type': 'general',
            'target_patterns': {}
        }

    def _calculate_difficulty(self, patterns: List[Dict[str, Any]]) -> str:
        """Calculate difficulty level based on error rates."""
        if not patterns:
            return 'beginner'

        avg_error_rate = sum(p['error_rate'] for p in patterns) / len(patterns)

        if avg_error_rate > 0.4:
            return 'challenging'
        elif avg_error_rate > 0.2:
            return 'intermediate'
        else:
            return 'beginner'
