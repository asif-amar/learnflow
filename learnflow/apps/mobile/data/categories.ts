export interface TopicItem {
  id: string;
  emoji: string;
  label: string;
}

export interface TopicCategory {
  title: string;
  topics: TopicItem[];
}

export const CATEGORIES: TopicCategory[] = [
  {
    title: 'TECHNOLOGY',
    topics: [
      { id: 'ai-ml', emoji: '🤖', label: 'AI / ML' },
      { id: 'web-dev', emoji: '🌐', label: 'Web Dev' },
      { id: 'cybersecurity', emoji: '🔐', label: 'Cybersecurity' },
      { id: 'blockchain', emoji: '⛓️', label: 'Blockchain' },
      { id: 'mobile', emoji: '📱', label: 'Mobile' },
      { id: 'cloud', emoji: '☁️', label: 'Cloud' },
    ],
  },
  {
    title: 'BUSINESS',
    topics: [
      { id: 'entrepreneurship', emoji: '🚀', label: 'Entrepreneurship' },
      { id: 'marketing', emoji: '📣', label: 'Marketing' },
      { id: 'investing', emoji: '💰', label: 'Investing' },
      { id: 'finance', emoji: '📊', label: 'Finance' },
      { id: 'leadership', emoji: '👔', label: 'Leadership' },
      { id: 'productivity', emoji: '⚡', label: 'Productivity' },
    ],
  },
  {
    title: 'SCIENCE',
    topics: [
      { id: 'physics', emoji: '⚛️', label: 'Physics' },
      { id: 'biology', emoji: '🧬', label: 'Biology' },
      { id: 'psychology', emoji: '🧠', label: 'Psychology' },
      { id: 'astronomy', emoji: '🔭', label: 'Astronomy' },
      { id: 'chemistry', emoji: '🧪', label: 'Chemistry' },
      { id: 'neuroscience', emoji: '🧩', label: 'Neuroscience' },
    ],
  },
  {
    title: 'CREATIVITY',
    topics: [
      { id: 'design', emoji: '🎨', label: 'Design' },
      { id: 'photography', emoji: '📸', label: 'Photography' },
      { id: 'writing', emoji: '✍️', label: 'Writing' },
      { id: 'music', emoji: '🎵', label: 'Music' },
      { id: 'filmmaking', emoji: '🎬', label: 'Filmmaking' },
      { id: 'animation', emoji: '🎞️', label: 'Animation' },
    ],
  },
  {
    title: 'LIFESTYLE',
    topics: [
      { id: 'fitness', emoji: '💪', label: 'Fitness' },
      { id: 'nutrition', emoji: '🥗', label: 'Nutrition' },
      { id: 'meditation', emoji: '🧘', label: 'Meditation' },
      { id: 'body-language', emoji: '🤝', label: 'Body Language' },
      { id: 'public-speaking', emoji: '🎤', label: 'Public Speaking' },
    ],
  },
  {
    title: 'WORLD',
    topics: [
      { id: 'history', emoji: '📜', label: 'History' },
      { id: 'philosophy', emoji: '💭', label: 'Philosophy' },
      { id: 'languages', emoji: '🗣️', label: 'Languages' },
      { id: 'geography', emoji: '🌍', label: 'Geography' },
      { id: 'politics', emoji: '🏛️', label: 'Politics' },
      { id: 'economics', emoji: '📈', label: 'Economics' },
    ],
  },
];
