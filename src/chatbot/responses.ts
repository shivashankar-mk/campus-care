import { OBSERVATION_CATEGORIES } from '../data/seedData.ts';
import type {
  CampusObservation,
  Complaint,
  ObservationCategory,
  UserProfile,
} from '../types.ts';
import { formatDateTime } from '../components/Icons.tsx';
import type { ChatAction } from './types.ts';

export const FALLBACK_MESSAGE =
  "I'm not sure I understood that. I can help you with reporting campus problems, tracking reports, exploring campus issues and understanding Campus Care.";

export const DEFAULT_SUGGESTIONS = [
  'Report a Campus Issue',
  'Track My Report',
  'Explore Campus Issues',
  'How Campus Care Works',
];

export function buildGreetingResponse(user: UserProfile | null): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  const greetingName = user ? ` ${user.name}` : '';
  return {
    content: `Hello${greetingName}! I am the Campus Care virtual assistant. I can help you report a campus problem, check how report tracking works, explore documented campus issues, or navigate the platform.`,
    actions: [
      { label: 'Report a Problem', page: 'report', variant: 'primary' },
      { label: 'Explore Issue Directory', page: 'observations', variant: 'secondary' },
    ],
    suggestedReplies: DEFAULT_SUGGESTIONS,
  };
}

export function buildReportStartResponse(
  detectedCategory: ObservationCategory | null,
): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  if (detectedCategory) {
    return {
      content:
        `You can submit a formal report using the **Report a Problem** page (authenticated with your Student Portal account, with optional photo evidence).\n\n` +
        `I noted this relates to **${detectedCategory}**. Which campus location is affected (for example: Ground Floor Corridor, FET Classrooms, Library, or Bus Bay)?`,
      actions: [
        { label: 'Open Report a Problem', page: 'report', variant: 'primary' },
      ],
      suggestedReplies: [
        'Ground Floor Corridor',
        'FET Classrooms (2nd & 3rd Floor)',
        'Library & Lecture Halls',
        'Campus Bus Bay',
      ],
    };
  }

  return {
    content:
      `Campus Care lets signed-in students submit facility, IT, transport, hygiene, or safety problems with exact location details and optional photo evidence.\n\n` +
      `What type of problem did you encounter? Select a category below or describe the issue, and I'll guide you to the **Report a Problem** form.`,
    actions: [
      { label: 'Open Report a Problem', page: 'report', variant: 'primary' },
    ],
    suggestedReplies: [...OBSERVATION_CATEGORIES.slice(0, 5)],
  };
}

export function buildReportLocationPrompt(category: ObservationCategory): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  return {
    content:
      `Got it — **${category}**.\n\n` +
      `Which campus location or building area is affected? Providing a clear floor or room number helps campus teams respond faster.`,
    actions: [
      { label: 'Go to Report a Problem', page: 'report', variant: 'primary' },
    ],
    suggestedReplies: [
      'Ground Floor Corridor & Utility Wing',
      'FET Classrooms (2nd & 3rd Floor)',
      'Central Library & Study Zone',
      'Main Campus Cafeteria',
    ],
  };
}

export function buildReportReadyResponse(
  category: ObservationCategory,
  location: string,
): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  return {
    content:
      `Thanks! Here is what to include when you submit your report:\n` +
      `• **Category:** ${category}\n` +
      `• **Location:** ${location}\n\n` +
      `Reports are submitted directly through the **Report a Problem** page (not through chat) so your account details, optional photo evidence, and reference code are recorded accurately.`,
    actions: [
      { label: 'Open Report a Problem', page: 'report', variant: 'primary' },
      { label: 'Explore Issue Directory', page: 'observations', variant: 'secondary' },
    ],
    suggestedReplies: ['Track My Report', 'How Campus Care Works'],
  };
}

export function buildTrackingOverviewResponse(
  user: UserProfile | null,
  complaints: Complaint[],
): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  if (user?.role === 'student') {
    const countText =
      complaints.length === 1
        ? 'You currently have **1** submitted report in your account.'
        : `You currently have **${complaints.length}** submitted reports in your account.`;

    const sampleRef = complaints[0]?.referenceCode || 'CC-2026-001';

    return {
      content:
        `Every submitted problem receives a unique reference code (such as \`${sampleRef}\`) and progresses through four stages: **Submitted → Under Review → In Progress → Resolved**.\n\n` +
        `${countText} You can enter a reference code here (for example \`${sampleRef}\`) to look it up, or open **My Reports** to view full timelines and administrator responses.`,
      actions: [
        { label: 'Open My Reports', page: 'track', variant: 'primary' },
      ],
      suggestedReplies: complaints[0]
        ? [complaints[0].referenceCode, 'Report a Campus Issue']
        : ['Report a Campus Issue', 'Explore Campus Issues'],
    };
  }

  return {
    content:
      `Every submitted problem receives a reference code and progresses through four stages: **Submitted → Under Review → In Progress → Resolved**.\n\n` +
      `For student privacy, personal complaint histories and administrator responses are only accessible after signing in to the **Student Portal**. Once signed in, open **My Reports** to inspect your live status timeline.`,
    actions: [
      { label: 'Open My Reports', page: 'track', variant: 'primary' },
      { label: 'Student Portal Sign In', page: 'student', variant: 'secondary' },
    ],
    suggestedReplies: ['How Campus Care Works', 'Report a Campus Issue'],
  };
}

export function buildRefLookupResponse(
  refCode: string,
  user: UserProfile | null,
  complaints: Complaint[],
): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
  matchedComplaint?: Complaint;
} {
  if (!user || user.role !== 'student') {
    return {
      content:
        `To look up **${refCode}**, please sign in with your Student Portal account first. Complaint details are kept private to the student who submitted them and campus administrators.`,
      actions: [
        { label: 'Student Portal Sign In', page: 'student', variant: 'primary' },
        { label: 'Go to My Reports', page: 'track', variant: 'secondary' },
      ],
      suggestedReplies: ['How Campus Care Works', 'Explore Campus Issues'],
    };
  }

  const found = complaints.find(
    (c) => c.referenceCode.toUpperCase() === refCode.toUpperCase(),
  );

  if (!found) {
    return {
      content:
        `I couldn't find **${refCode}** in your signed-in student account (${user.name}).\n\n` +
        `Please check the reference code or open **My Reports** to browse all complaints submitted under your account.`,
      actions: [
        { label: 'Open My Reports', page: 'track', variant: 'primary' },
      ],
      suggestedReplies: ['Track My Report', 'Report a Campus Issue'],
    };
  }

  return {
    content:
      `Here is the latest recorded status for **${found.referenceCode}**:\n` +
      `• **Title:** ${found.title}\n` +
      `• **Status:** ${found.status}\n` +
      `• **Location:** ${found.location}\n` +
      `• **Last Updated:** ${formatDateTime(found.updatedAt)}\n` +
      (found.adminResponse
        ? `• **Admin Response:** ${found.adminResponse}`
        : `• **Admin Response:** Awaiting initial review by the Campus Care administration desk.`),
    actions: [{ label: 'View Full Timeline in My Reports', page: 'track', variant: 'primary' }],
    suggestedReplies: ['Report a Campus Issue', 'Explore Campus Issues'],
    matchedComplaint: found,
  };
}

export function buildExploreIssuesResponse(
  observations: CampusObservation[],
): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  const previewList = observations
    .slice(0, 5)
    .map(
      (o) =>
        `• **#${String(o.number).padStart(2, '0')} ${o.title}** (${o.category}) — ${o.locationHint}`,
    )
    .join('\n');

  return {
    content:
      `The **Issue Directory** currently documents **${observations.length}** campus issues across infrastructure, connectivity, classrooms, transport, hygiene, safety, and student amenities.\n\n` +
      `Here are a few documented items:\n${previewList}\n\n` +
      `Open the **Issue Directory** to search, filter by category, switch between Card and Table views, inspect **Issue Details**, or pre-fill a report.`,
    actions: [
      { label: 'Explore Issue Directory', page: 'observations', variant: 'primary' },
      { label: 'Report a Problem', page: 'report', variant: 'secondary' },
    ],
    suggestedReplies: [
      'Campus Facilities Information',
      'Safety Assistance',
      'Report a Campus Issue',
    ],
  };
}

export function buildFacilitiesResponse(observations: CampusObservation[]): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  const facilityItems = observations
    .filter((o) =>
      [
        'Infrastructure',
        'IT & Connectivity',
        'Classroom & Labs',
        'Transport',
        'Student Amenities',
      ].includes(o.category),
    )
    .slice(0, 5)
    .map((o) => `• **${o.title}** (${o.category}): ${o.locationHint}`)
    .join('\n');

  return {
    content:
      `Campus Care tracks facility and service areas documented across the JAIN (Deemed-to-be University) FET campus, including:\n\n` +
      `${facilityItems}\n\n` +
      `You can explore all documented facility items and suggested engineering improvements in the **Issue Directory**, or submit a new facility report via **Report a Problem**.`,
    actions: [
      { label: 'Open Issue Directory', page: 'observations', variant: 'primary' },
      { label: 'Report a Problem', page: 'report', variant: 'secondary' },
    ],
    suggestedReplies: ['Safety Assistance', 'Report a Campus Issue'],
  };
}

export function buildSafetyResponse(observations: CampusObservation[]): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  const safetyItems = observations.filter(
    (o) =>
      o.category === 'Campus Safety' ||
      o.title.toLowerCase().includes('leak') ||
      o.title.toLowerCase().includes('hazard'),
  );

  const listed =
    safetyItems.length > 0
      ? safetyItems
          .map((o) => `• **${o.title}** (${o.locationHint}): ${o.description}`)
          .join('\n')
      : '• Documented campus safety hazards are listed under the **Campus Safety** category in the Issue Directory.';

  return {
    content:
      `For campus safety concerns documented in Campus Care:\n\n` +
      `${listed}\n\n` +
      `If you observe an active safety hazard on campus, please log its exact building/floor location and attach a photo using **Report a Problem** under the **Campus Safety** category so campus administrators can review it promptly.`,
    actions: [
      { label: 'Report a Safety Issue', page: 'report', variant: 'primary' },
      { label: 'View Issue Directory', page: 'observations', variant: 'secondary' },
    ],
    suggestedReplies: ['Track My Report', 'How Campus Care Works'],
  };
}

export function buildHowItWorksResponse(): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  return {
    content:
      `**Campus Care** is a Smart Campus Observation & Complaint Management System for JAIN (Deemed-to-be University), Faculty of Engineering and Technology (B.Tech CSE CTIS).\n\n` +
      `1. **Explore Campus Issues:** Browse documented findings in the **Issue Directory** by category or keyword.\n` +
      `2. **Report a Problem:** Sign in via the **Student Portal**, select a category and location, describe the problem, and attach an optional photo.\n` +
      `3. **Track in My Reports:** Follow your complaint across **Submitted → Under Review → In Progress → Resolved** and read official administrator responses.\n` +
      `4. **Admin Portal:** Campus administrators triage reports, update statuses, post responses, and manage the Issue Directory.`,
    actions: [
      { label: 'Explore Issue Directory', page: 'observations', variant: 'primary' },
      { label: 'Open Student Portal', page: 'student', variant: 'secondary' },
    ],
    suggestedReplies: [
      'Report a Campus Issue',
      'Track My Report',
      'Campus Facilities Information',
    ],
  };
}

export function buildStudentPortalResponse(user: UserProfile | null): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  if (user?.role === 'student') {
    return {
      content: `You are currently signed in to the **Student Portal** as **${user.name}** (${user.usn || user.department}). You can view your KPI summary, submit new reports, and inspect your complaint history.`,
      actions: [
        { label: 'Open Student Dashboard', page: 'student', variant: 'primary' },
        { label: 'Report a Problem', page: 'report', variant: 'secondary' },
      ],
      suggestedReplies: ['Track My Report', 'Explore Campus Issues'],
    };
  }

  return {
    content: `Use the **Student Portal** to sign in with your university email (or register a new student account with your USN). Once signed in, you can submit complaints, attach photo evidence, and track status updates.`,
    actions: [
      { label: 'Open Student Portal', page: 'student', variant: 'primary' },
    ],
    suggestedReplies: ['How Campus Care Works', 'Explore Campus Issues'],
  };
}

export function buildAdminPortalResponse(): {
  content: string;
  actions: ChatAction[];
  suggestedReplies: string[];
} {
  return {
    content: `The **Admin Portal** is for authorized campus administrators to review submitted complaints, update resolution statuses, publish official responses, and add or edit items in the **Issue Directory**.`,
    actions: [
      { label: 'Open Admin Portal', page: 'admin', variant: 'primary' },
    ],
    suggestedReplies: ['How Campus Care Works', 'Explore Campus Issues'],
  };
}
