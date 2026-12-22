export const DEFAULT_CATEGORIES = [
  {
    slug: 'physical-growth',
    name: 'Physical Growth',
    color: '#22C55E',
    icon: 'Dumbbell',
    sort_order: 1,
    habits: [
      { title: 'Exercise / Gym', description: 'Strength training, cardio, or intentional movement.', target_value: 45, target_unit: 'min' },
      { title: 'Daily steps', description: 'Stay active throughout the day.', target_value: 8000, target_unit: 'steps' },
      { title: 'Drink enough water', description: 'Keep hydration consistent.', target_value: 2.5, target_unit: 'liters' },
      { title: 'Healthy nutrition', description: 'Eat whole, nutrient-dense meals.', target_value: null, target_unit: '' },
      { title: 'Sleep 7–8 hours', description: 'Prioritize recovery and sleep consistency.', target_value: 7.5, target_unit: 'hours' },
    ],
  },
  {
    slug: 'knowledge',
    name: 'Knowledge',
    color: '#38BDF8',
    icon: 'BookOpen',
    sort_order: 2,
    habits: [
      { title: 'Read 10 pages', description: 'Read non-fiction or meaningful literature daily.', target_value: 10, target_unit: 'pages' },
      { title: 'Listen to an educational podcast', description: 'Turn commute or walk time into learning.', target_value: 20, target_unit: 'min' },
      { title: 'Learn something new', description: 'Explore a concept, note, or mental model.', target_value: null, target_unit: '' },
      { title: 'Read educational articles', description: 'Deep-read curated articles instead of feeds.', target_value: 1, target_unit: 'article' },
    ],
  },
  {
    slug: 'career-and-skills',
    name: 'Career and Skills',
    color: '#A855F7',
    icon: 'Code2',
    sort_order: 3,
    habits: [
      { title: 'Coding practice', description: 'Sharpen problem-solving and technical execution.', target_value: 45, target_unit: 'min' },
      { title: 'Learn a new skill', description: 'Deliberate practice on a high-leverage skill.', target_value: 30, target_unit: 'min' },
      { title: 'Work on a personal project', description: 'Move a meaningful project forward.', target_value: 30, target_unit: 'min' },
      { title: 'Improve communication', description: 'Practice writing, speaking, or active listening.', target_value: null, target_unit: '' },
    ],
  },
  {
    slug: 'mental-growth',
    name: 'Mental Growth',
    color: '#F59E0B',
    icon: 'Brain',
    sort_order: 4,
    habits: [
      { title: 'Meditation', description: 'Quiet the mind and train attention.', target_value: 10, target_unit: 'min' },
      { title: 'Journaling', description: 'Reflect on thoughts, wins, and clarity.', target_value: 1, target_unit: 'entry' },
      { title: 'Gratitude practice', description: 'Write or acknowledge what you appreciate.', target_value: 3, target_unit: 'items' },
      { title: 'Avoid unnecessary scrolling', description: 'Protect focus from mindless feeds.', target_value: null, target_unit: '' },
    ],
  },
  {
    slug: 'personal-discipline',
    name: 'Personal Discipline',
    color: '#10B981',
    icon: 'ShieldCheck',
    sort_order: 5,
    habits: [
      { title: 'Wake up on time', description: 'Start the morning on your terms.', target_value: null, target_unit: '' },
      { title: 'Make the bed', description: 'First small win of the day.', target_value: null, target_unit: '' },
      { title: 'Plan the day', description: 'Define priorities before reacting to noise.', target_value: 10, target_unit: 'min' },
      { title: 'Complete the most important task', description: 'Finish your #1 priority before distractions.', target_value: 1, target_unit: 'task' },
    ],
  },
  {
    slug: 'personal-life',
    name: 'Personal Life',
    color: '#EC4899',
    icon: 'Heart',
    sort_order: 6,
    habits: [
      { title: 'Spend quality time with family', description: 'Be genuinely present with loved ones.', target_value: 30, target_unit: 'min' },
      { title: 'Help someone', description: 'Support a colleague, friend, or family member.', target_value: null, target_unit: '' },
      { title: 'Practice kindness', description: 'Act with patience and generosity.', target_value: null, target_unit: '' },
      { title: 'Limit screen time', description: 'Disconnect intentionally in the evening.', target_value: null, target_unit: '' },
    ],
  },
]

export const MOTIVATIONAL_QUOTES = [
  {
    quote: 'Progress, not perfection.',
    author: '1% Better Philosophy',
  },
  {
    quote: 'Small improvements create big changes.',
    author: '1% Better Philosophy',
  },
  {
    quote: 'Your only competition is yesterday’s you.',
    author: '1% Better Philosophy',
  },
  {
    quote: 'Consistency beats motivation.',
    author: '1% Better Philosophy',
  },
  {
    quote: 'Don’t compete with people. Compete with yesterday’s version of yourself.',
    author: '1% Better Philosophy',
  },
  {
    quote: 'You don’t need to change your entire life in one day. You only need to improve a little every day.',
    author: '1% Better Philosophy',
  },
  {
    quote: 'Discipline is choosing between what you want now and what you want most.',
    author: 'Abraham Lincoln',
  },
  {
    quote: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    author: 'Will Durant',
  },
  {
    quote: 'A 1% daily improvement compounds into 37x growth in a single year.',
    author: 'Compound Growth Principle',
  },
]

export function getDailyQuote(dateKey) {
  let hash = 0
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 997
  }
  return MOTIVATIONAL_QUOTES[hash % MOTIVATIONAL_QUOTES.length]
}

export const JOURNAL_QUESTIONS = [
  {
    key: 'biggest_achievement',
    question: 'What was my biggest achievement today?',
    placeholder: 'Describe a win, milestone, or moment of discipline...',
  },
  {
    key: 'learned_today',
    question: 'What did I learn today?',
    placeholder: 'A new insight, technical concept, or personal realization...',
  },
  {
    key: 'improve_tomorrow',
    question: 'What could I improve tomorrow?',
    placeholder: 'One concrete adjustment to make tomorrow 1% better...',
  },
  {
    key: 'grateful_for',
    question: 'What am I grateful for?',
    placeholder: 'People, health, opportunities, or quiet moments...',
  },
  {
    key: 'biggest_challenge',
    question: 'What was today’s biggest challenge?',
    placeholder: 'What tested your focus or patience, and how did you respond?',
  },
]

export const FOCUS_PRESETS = [
  { id: 'focus-25', label: '25m Focus', minutes: 25, type: 'focus' },
  { id: 'break-5', label: '5m Break', minutes: 5, type: 'break' },
  { id: 'focus-50', label: '50m Focus', minutes: 50, type: 'focus' },
  { id: 'break-10', label: '10m Break', minutes: 10, type: 'break' },
]

export const CATEGORY_COLORS = [
  '#22C55E',
  '#10B981',
  '#38BDF8',
  '#6366F1',
  '#A855F7',
  '#EC4899',
  '#F59E0B',
  '#EF4444',
]
