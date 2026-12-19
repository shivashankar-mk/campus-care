import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Check,
  ClipboardList,
  Compass,
  Copy,
  FilePlus2,
  HelpCircle,
  MessageSquare,
  Minus,
  RotateCcw,
  SendHorizontal,
  ShieldAlert,
  X,
} from 'lucide-react';
import { processUserMessage } from '../chatbot/engine.ts';
import { PREDEFINED_STARTERS } from '../chatbot/intents.ts';
import type {
  ChatbotContextState,
  ChatIntentId,
  ChatMessage,
} from '../chatbot/types.ts';
import { fetchComplaints } from '../lib/api.ts';
import type { CampusObservation, Complaint, UserProfile } from '../types.ts';
import type { PageView } from './AppShell.tsx';
import { CampusCareLogo } from './Icons.tsx';

interface FloatingAssistantProps {
  user: UserProfile | null;
  observations: CampusObservation[];
  onNavigate: (page: PageView) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

function StarterIcon({ id }: { id: ChatIntentId }) {
  switch (id) {
    case 'report_issue':
      return <FilePlus2 className="w-3.5 h-3.5 text-blue-700" />;
    case 'track_report':
      return <ClipboardList className="w-3.5 h-3.5 text-amber-700" />;
    case 'explore_issues':
      return <Compass className="w-3.5 h-3.5 text-[#0B1F3A]" />;
    case 'campus_facilities':
      return <Building2 className="w-3.5 h-3.5 text-sky-700" />;
    case 'safety_assistance':
      return <ShieldAlert className="w-3.5 h-3.5 text-red-700" />;
    default:
      return <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />;
  }
}

function renderFormattedLine(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="font-mono text-[11px] bg-slate-100 text-[#0B1F3A] px-1 py-0.5 rounded border border-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function FloatingAssistant({
  user,
  observations,
  onNavigate,
  onNotify,
}: FloatingAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatState, setChatState] = useState<ChatbotContextState>({
    step: 'idle',
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'student') {
      setComplaints([]);
      return;
    }
    let cancelled = false;
    fetchComplaints()
      .then((list) => {
        if (!cancelled) setComplaints(list);
      })
      .catch(() => {
        // Non-blocking: assistant still provides general tracking guidance
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }

    typingTimerRef.current = window.setTimeout(() => {
      const { reply, nextState } = processUserMessage(trimmed, chatState, {
        observations,
        complaints,
        user,
      });
      setMessages((prev) => [...prev, reply]);
      setChatState(nextState);
      setIsTyping(false);
    }, 320);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleNewConversation = () => {
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }
    setMessages([]);
    setChatState({ step: 'idle' });
    setIsTyping(false);
    setInput('');
  };

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('error', 'Unable to copy to clipboard.');
    }
  };

  const handleActionClick = (page?: PageView) => {
    if (!page) return;
    onNavigate(page);
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Expandable Floating Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Campus Care Assistant"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-3 sm:inset-auto sm:bottom-[5.5rem] sm:right-5 z-50 sm:w-[400px] sm:h-[570px] sm:max-h-[calc(100vh-7rem)] bg-white border border-slate-200 rounded-xl shadow-[0_20px_48px_-12px_rgba(11,31,58,0.22)] flex flex-col overflow-hidden"
          >
            {/* Panel Header */}
            <header className="px-4 py-3 bg-[#0B1F3A] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <CampusCareLogo className="w-7 h-7 shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold leading-tight truncate">
                    Campus Care Assistant
                  </p>
                  <p className="text-[11px] text-sky-200 flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span className="truncate">Online · Campus Guide</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleNewConversation}
                  title="New conversation"
                  aria-label="New conversation"
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Minimize assistant"
                  aria-label="Minimize assistant"
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Scrollable Conversation Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <p className="font-semibold text-[#0B1F3A] mb-1">
                      Welcome to Campus Care Assistant
                    </p>
                    <p className="text-xs text-slate-600">
                      Select a topic below or ask a question about reporting
                      problems, tracking reports, campus facilities, or safety
                      assistance.
                    </p>
                  </div>

                  {/* 6 Predefined Starter Cards */}
                  <div className="grid grid-cols-1 gap-2">
                    {PREDEFINED_STARTERS.map((starter) => (
                      <button
                        key={starter.id}
                        type="button"
                        onClick={() => sendMessage(starter.prompt)}
                        className="group w-full text-left bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2.5 transition-all duration-150"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                            <StarterIcon id={starter.id} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {starter.title}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {starter.description}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 cc-arrow" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg, idx) => {
                    const isLatestAssistant =
                      msg.role === 'assistant' && idx === messages.length - 1;

                    if (msg.role === 'user') {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[85%] bg-[#0B1F3A] text-white px-3.5 py-2 rounded-lg text-xs sm:text-sm leading-relaxed shadow-xs">
                            {msg.content}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={msg.id} className="space-y-2.5">
                        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2 shadow-xs">
                          <div className="text-xs sm:text-[13px] text-slate-700 leading-relaxed space-y-1.5">
                            {msg.content.split('\n').map((line, lineIdx) =>
                              line.trim() === '' ? (
                                <div key={lineIdx} className="h-0.5" />
                              ) : (
                                <p key={lineIdx}>{renderFormattedLine(line)}</p>
                              ),
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {msg.actions?.map((action) => (
                                <button
                                  key={action.label}
                                  type="button"
                                  onClick={() => handleActionClick(action.page)}
                                  className={`cc-btn group h-7 inline-flex items-center gap-1 px-2.5 text-[11px] font-semibold rounded-md ${
                                    action.variant === 'primary'
                                      ? 'cc-btn-primary text-white bg-[#0B1F3A] hover:bg-blue-700'
                                      : 'text-slate-700 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:text-[#0B1F3A]'
                                  }`}
                                >
                                  <span>{action.label}</span>
                                  <ArrowRight className="w-3 h-3 cc-arrow" />
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCopy(msg)}
                              aria-label="Copy response"
                              className="h-6 inline-flex items-center gap-1 px-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-800 rounded transition-colors ml-auto"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-700">
                                    Copied
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {isLatestAssistant &&
                          msg.suggestedReplies &&
                          msg.suggestedReplies.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {msg.suggestedReplies.map((replyText) => (
                                <button
                                  key={replyText}
                                  type="button"
                                  onClick={() => sendMessage(replyText)}
                                  className="cc-btn h-7 px-2.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 hover:text-[#0B1F3A] rounded-md"
                                >
                                  {replyText}
                                </button>
                              ))}
                            </div>
                          )}
                      </div>
                    );
                  })}

                  {isTyping && (
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 w-fit flex items-center gap-1.5 shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '120ms' }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '240ms' }}
                      />
                    </div>
                  )}
                </>
              )}
              <div ref={threadEndRef} />
            </div>

            {/* Message Composer */}
            <div className="border-t border-slate-200 bg-white p-3 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <form
                onSubmit={handleFormSubmit}
                className="flex items-end gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 focus-within:bg-white focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15 transition-all"
              >
                <label htmlFor="floating-assistant-input" className="sr-only">
                  Ask Campus Care Assistant
                </label>
                <textarea
                  ref={textareaRef}
                  id="floating-assistant-input"
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about reporting, tracking, or campus issues..."
                  className="flex-1 resize-none bg-transparent px-2 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none max-h-24"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  aria-label="Send message"
                  className="cc-btn cc-btn-primary h-8 w-8 inline-flex items-center justify-center text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-40 disabled:pointer-events-none rounded-lg shrink-0"
                >
                  <SendHorizontal className="w-4 h-4" />
                </button>
              </form>
              <p className="mt-1.5 text-center text-[10px] text-slate-400">
                Rule-based Campus Care Virtual Assistant · Predefined guidance
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button (60x60px) */}
      <div
        className={`fixed bottom-5 right-5 z-50 group pb-[env(safe-area-inset-bottom)] ${
          isOpen ? 'hidden sm:block' : ''
        }`}
      >
        {!isOpen && (
          <div
            role="tooltip"
            className="pointer-events-none hidden sm:block absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md bg-[#0B1F3A] text-white text-xs font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shadow-md"
          >
            Campus Care Assistant
          </div>
        )}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={
            isOpen ? 'Close Campus Care Assistant' : 'Campus Care Assistant'
          }
          title="Campus Care Assistant"
          className="relative w-[60px] h-[60px] rounded-full bg-[#0B1F3A] hover:bg-[#132E54] text-white flex items-center justify-center shadow-[0_8px_24px_-4px_rgba(29,78,216,0.45)] hover:shadow-[0_12px_28px_-4px_rgba(37,99,235,0.55)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-white" />
          ) : (
            <MessageSquare className="w-6 h-6 text-white" />
          )}
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
          />
        </button>
      </div>
    </>
  );
}
