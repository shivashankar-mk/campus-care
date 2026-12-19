import {
  detectCategoryFromText,
  detectIntent,
  extractReferenceCode,
} from './intents.ts';
import {
  buildAdminPortalResponse,
  buildExploreIssuesResponse,
  buildFacilitiesResponse,
  buildGreetingResponse,
  buildHowItWorksResponse,
  buildRefLookupResponse,
  buildReportLocationPrompt,
  buildReportReadyResponse,
  buildReportStartResponse,
  buildSafetyResponse,
  buildStudentPortalResponse,
  buildTrackingOverviewResponse,
  DEFAULT_SUGGESTIONS,
  FALLBACK_MESSAGE,
} from './responses.ts';
import type {
  ChatbotContextState,
  ChatbotDataContext,
  ChatMessage,
} from './types.ts';

function makeAssistantMessage(
  partial: Omit<ChatMessage, 'id' | 'role' | 'timestamp'>,
): ChatMessage {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'assistant',
    timestamp: new Date().toISOString(),
    ...partial,
  };
}

export function processUserMessage(
  rawInput: string,
  state: ChatbotContextState,
  data: ChatbotDataContext,
): {
  reply: ChatMessage;
  nextState: ChatbotContextState;
} {
  const input = rawInput.trim();
  const refCode = extractReferenceCode(input);

  // Direct reference code lookup takes priority at any point
  if (refCode) {
    const res = buildRefLookupResponse(refCode, data.user, data.complaints);
    return {
      reply: makeAssistantMessage(res),
      nextState: { step: 'idle' },
    };
  }

  // Handle multi-turn Reporting follow-up states
  if (state.step === 'reporting_category') {
    const detectedCat = detectCategoryFromText(input);
    if (detectedCat) {
      return {
        reply: makeAssistantMessage(buildReportLocationPrompt(detectedCat)),
        nextState: {
          step: 'reporting_location',
          selectedCategory: detectedCat,
        },
      };
    }
  }

  if (state.step === 'reporting_location' && state.selectedCategory) {
    // If the user didn't switch to another top-level intent, treat their reply as a location
    const intentCheck = detectIntent(input);
    if (intentCheck === 'fallback' || intentCheck === 'campus_facilities') {
      return {
        reply: makeAssistantMessage(
          buildReportReadyResponse(state.selectedCategory, input),
        ),
        nextState: { step: 'idle' },
      };
    }
  }

  const intent = detectIntent(input);

  switch (intent) {
    case 'greeting':
      return {
        reply: makeAssistantMessage(buildGreetingResponse(data.user)),
        nextState: { step: 'idle' },
      };

    case 'report_issue': {
      const detectedCat = detectCategoryFromText(input);
      return {
        reply: makeAssistantMessage(buildReportStartResponse(detectedCat)),
        nextState: detectedCat
          ? { step: 'reporting_location', selectedCategory: detectedCat }
          : { step: 'reporting_category' },
      };
    }

    case 'track_report':
      return {
        reply: makeAssistantMessage(
          buildTrackingOverviewResponse(data.user, data.complaints),
        ),
        nextState: { step: 'tracking_ref' },
      };

    case 'explore_issues':
      return {
        reply: makeAssistantMessage(
          buildExploreIssuesResponse(data.observations),
        ),
        nextState: { step: 'idle' },
      };

    case 'campus_facilities':
      return {
        reply: makeAssistantMessage(buildFacilitiesResponse(data.observations)),
        nextState: { step: 'idle' },
      };

    case 'safety_assistance':
      return {
        reply: makeAssistantMessage(buildSafetyResponse(data.observations)),
        nextState: { step: 'idle' },
      };

    case 'how_it_works':
      return {
        reply: makeAssistantMessage(buildHowItWorksResponse()),
        nextState: { step: 'idle' },
      };

    case 'student_portal':
      return {
        reply: makeAssistantMessage(buildStudentPortalResponse(data.user)),
        nextState: { step: 'idle' },
      };

    case 'admin_portal':
      return {
        reply: makeAssistantMessage(buildAdminPortalResponse()),
        nextState: { step: 'idle' },
      };

    default:
      return {
        reply: makeAssistantMessage({
          content: FALLBACK_MESSAGE,
          suggestedReplies: DEFAULT_SUGGESTIONS,
        }),
        nextState: { step: 'idle' },
      };
  }
}
