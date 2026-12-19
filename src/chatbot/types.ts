import type {
  CampusObservation,
  Complaint,
  ObservationCategory,
  UserProfile,
} from '../types.ts';
import type { PageView } from '../components/AppShell.tsx';

export type ChatIntentId =
  | 'greeting'
  | 'report_issue'
  | 'track_report'
  | 'lookup_ref'
  | 'explore_issues'
  | 'campus_facilities'
  | 'safety_assistance'
  | 'how_it_works'
  | 'student_portal'
  | 'admin_portal'
  | 'fallback';

export type ConversationStep =
  | 'idle'
  | 'reporting_category'
  | 'reporting_location'
  | 'tracking_ref';

export interface ChatAction {
  label: string;
  page?: PageView;
  variant?: 'primary' | 'secondary';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actions?: ChatAction[];
  suggestedReplies?: string[];
  matchedComplaint?: Complaint;
}

export interface ChatbotContextState {
  step: ConversationStep;
  selectedCategory?: ObservationCategory;
  selectedLocation?: string;
}

export interface ChatbotDataContext {
  observations: CampusObservation[];
  complaints: Complaint[];
  user: UserProfile | null;
}

export interface PredefinedStarter {
  id: ChatIntentId;
  title: string;
  description: string;
  prompt: string;
}
