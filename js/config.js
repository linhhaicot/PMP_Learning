export const DOMAINS = ['governance', 'scope', 'schedule', 'finance', 'stakeholders', 'resources', 'risk'];

export const DOMAIN_LABELS = {
  governance: 'Governance',
  scope: 'Scope',
  schedule: 'Schedule',
  finance: 'Finance',
  stakeholders: 'Stakeholders',
  resources: 'Resources',
  risk: 'Risk',
};

export const TAGS = ['agile', 'predictive', 'hybrid', 'ethics'];

export const MEDIUM_MIN = 30;
export const MEDIUM_MAX = 90;

export const SESSION_TYPES = {
  quick: { label: 'Quick (10)', count: 10, mode: 'practice' },
  medium: { label: 'Medium (30-90)', mode: 'practice' },
  long: { label: 'Long (175)', count: 175, mode: 'practice' },
  mock: { label: 'Mock Exam (175, timed)', count: 175, mode: 'exam', minutes: 230 },
  review: { label: 'Review wrong answers', mode: 'practice' },
};

export const MASTERY_STREAK = 2;
export const REVIEW_SESSION_SIZE = 20;
export const EXPORT_REMINDER_DAYS = 14;
