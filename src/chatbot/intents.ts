import { OBSERVATION_CATEGORIES } from '../data/seedData.ts';
import type { ObservationCategory } from '../types.ts';
import type { ChatIntentId, PredefinedStarter } from './types.ts';

export const PREDEFINED_STARTERS: PredefinedStarter[] = [
  {
    id: 'report_issue',
    title: 'Report a Campus Issue',
    description: 'Step-by-step guidance to log a facility or IT problem.',
    prompt: 'Report a Campus Issue',
  },
  {
    id: 'track_report',
    title: 'Track My Report',
    description: 'Check how complaint status stages and lookup work.',
    prompt: 'Track My Report',
  },
  {
    id: 'explore_issues',
    title: 'Explore Campus Issues',
    description: 'Browse documented campus issues in the Issue Directory.',
    prompt: 'Explore Campus Issues',
  },
  {
    id: 'campus_facilities',
    title: 'Campus Facilities Information',
    description: 'View documented facility, Wi-Fi, transport, and amenity areas.',
    prompt: 'Campus Facilities Information',
  },
  {
    id: 'safety_assistance',
    title: 'Safety Assistance',
    description: 'Learn how campus safety hazards are documented and reported.',
    prompt: 'Safety Assistance',
  },
  {
    id: 'how_it_works',
    title: 'How Campus Care Works',
    description: 'Understand the end-to-end Campus Care workflow.',
    prompt: 'How Campus Care Works',
  },
];

const REFERENCE_CODE_REGEX = /\bCC-\d{4}-\d{3,}\b/i;

export function extractReferenceCode(input: string): string | null {
  const match = input.match(REFERENCE_CODE_REGEX);
  return match ? match[0].toUpperCase() : null;
}

export function detectCategoryFromText(input: string): ObservationCategory | null {
  const q = input.toLowerCase();

  for (const cat of OBSERVATION_CATEGORIES) {
    if (q.includes(cat.toLowerCase())) {
      return cat;
    }
  }

  if (/\b(pipe|leak|leaking|water|wall|wallpaper|building|plumbing)\b/.test(q)) {
    return 'Infrastructure';
  }
  if (/\b(wifi|wi-fi|internet|network|slow|connectivity|lms)\b/.test(q)) {
    return 'IT & Connectivity';
  }
  if (/\b(projector|classroom|lab|hdmi|vga|screen|av|lecture)\b/.test(q)) {
    return 'Classroom & Labs';
  }
  if (/\b(bus|suspension|transport|commute|shuttle)\b/.test(q)) {
    return 'Transport';
  }
  if (/\b(waste|dustbin|trash|plate|plates|cafeteria|hygiene|clean|restroom)\b/.test(q)) {
    return 'Hygiene & Waste';
  }
  if (/\b(safety|hazard|honeycomb|dangerous|unsafe|slippery)\b/.test(q)) {
    return 'Campus Safety';
  }
  if (/\b(playground|sports|bench|benches|seating|amenity|amenities)\b/.test(q)) {
    return 'Student Amenities';
  }

  return null;
}

interface IntentRule {
  intent: ChatIntentId;
  phrases: string[];
  keywords: string[];
}

const INTENT_RULES: IntentRule[] = [
  {
    intent: 'report_issue',
    phrases: [
      'report a campus issue',
      'report a problem',
      'report an issue',
      'submit an issue',
      'submit a complaint',
      'file a complaint',
      'how can i complain',
      'process to report',
      'want to report',
      'log an issue',
    ],
    keywords: [
      'report',
      'complain',
      'complaint',
      'submit',
      'broken',
      'damaged',
      'not working',
      'issue',
      'problem',
      'fix',
      'leak',
      'leaking',
      'projector',
      'slow wifi',
    ],
  },
  {
    intent: 'track_report',
    phrases: [
      'track my report',
      'track my complaint',
      'check status',
      'complaint status',
      'report status',
      'where is my report',
      'my reports',
    ],
    keywords: ['track', 'status', 'progress', 'reference', 'timeline', 'update'],
  },
  {
    intent: 'explore_issues',
    phrases: [
      'explore campus issues',
      'issue directory',
      'recent campus issues',
      'documented issues',
      'list of issues',
      'browse issues',
    ],
    keywords: ['directory', 'explore', 'browse', 'observations', 'issues'],
  },
  {
    intent: 'safety_assistance',
    phrases: ['safety assistance', 'campus safety', 'safety hazard'],
    keywords: ['safety', 'hazard', 'honeycomb', 'unsafe', 'danger', 'slippery'],
  },
  {
    intent: 'campus_facilities',
    phrases: ['campus facilities', 'campus facilities information', 'facility info'],
    keywords: [
      'facility',
      'facilities',
      'wifi',
      'wi-fi',
      'cafeteria',
      'playground',
      'library',
      'bus',
      'parking',
      'seating',
      'classroom',
    ],
  },
  {
    intent: 'how_it_works',
    phrases: [
      'how campus care works',
      'how does campus care work',
      'how it works',
      'what is campus care',
    ],
    keywords: ['how', 'works', 'guide', 'about', 'workflow', 'process'],
  },
  {
    intent: 'student_portal',
    phrases: ['student portal', 'student login', 'student account'],
    keywords: ['login', 'sign in', 'register', 'usn', 'account'],
  },
  {
    intent: 'admin_portal',
    phrases: ['admin portal', 'admin dashboard', 'issue management'],
    keywords: ['admin', 'administrator', 'operations'],
  },
  {
    intent: 'greeting',
    phrases: ['good morning', 'good afternoon', 'good evening'],
    keywords: ['hi', 'hello', 'hey', 'greetings'],
  },
];

export function detectIntent(input: string): ChatIntentId {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return 'fallback';

  if (extractReferenceCode(normalized)) {
    return 'lookup_ref';
  }

  let bestIntent: ChatIntentId = 'fallback';
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;

    for (const phrase of rule.phrases) {
      if (normalized.includes(phrase)) {
        score += 5;
      }
    }

    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        score += 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIntent = rule.intent;
    }
  }

  return bestScore > 0 ? bestIntent : 'fallback';
}
