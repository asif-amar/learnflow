import type { Topic, DifficultyLevel, LearningStyle } from './types';

export const TOPICS: { value: Topic; label: string; emoji: string }[] = [
  { value: 'science', label: 'Science', emoji: '🔬' },
  { value: 'history', label: 'History', emoji: '📜' },
  { value: 'math', label: 'Mathematics', emoji: '📐' },
  { value: 'language', label: 'Language', emoji: '📚' },
  { value: 'technology', label: 'Technology', emoji: '💻' },
  { value: 'philosophy', label: 'Philosophy', emoji: '🤔' },
  { value: 'art', label: 'Art & Design', emoji: '🎨' },
  { value: 'health', label: 'Health', emoji: '🏥' },
  { value: 'psychology', label: 'Psychology', emoji: '🧠' },
  { value: 'economics', label: 'Economics', emoji: '📈' },
];

export const DIFFICULTY_LEVELS: { value: DifficultyLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export const LEARNING_STYLES: { value: LearningStyle; label: string; description: string }[] = [
  { value: 'visual', label: 'Visual', description: 'Images, diagrams, and videos' },
  { value: 'reading', label: 'Reading', description: 'Text-based facts and articles' },
  { value: 'interactive', label: 'Interactive', description: 'Quizzes and debates' },
  { value: 'mixed', label: 'Mixed', description: 'A bit of everything' },
];

export const FEED_CONFIG = {
  PAGE_SIZE: 10,
  PRELOAD_COUNT: 2,
  MAX_RENDERED: 5,
  VIEW_THRESHOLD: 0.5,
  COMPLETE_THRESHOLD: 0.9,
} as const;
