import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Headphones,
  Send,
  X,
} from 'lucide-react';
import { SUPPORT_FAQS } from '../lib/constants';
import type { SupportTicketItem } from '../hooks/useBlueVault';

interface SupportSheetProps {
  open: boolean;
  onClose: () => void;
  tickets: SupportTicketItem[];
  onSubmitTicket: (
    subject: string,
    message: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function SupportSheet({
  open,
  onClose,
  tickets,
  onSubmitTicket,
}: SupportSheetProps) {
  const [subject, setSubject] = useState('UPI / Bank Withdrawal Help');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await onSubmitTicket(subject, message);
      if (res.ok) {
        setMessage('');
        setFeedback({
          type: 'ok',
          text: 'Support request received. Our 24x7 team will respond shortly.',
        });
      } else {
        setFeedback({
          type: 'err',
          text: res.error || 'Could not submit request.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="24x7 Customer Support"
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#082256]/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-h-[88%] rounded-t-[28px] flex flex-col overflow-hidden border-t border-x border-sky-300/30 pb-safe">
        <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mt-2.5 mb-0.5 shrink-0" />
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-sky-200/12 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/18 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                24x7 Customer Care
              </h2>
              <p className="text-[11px] text-sky-200/75 truncate">
                Instant support for UPI, Bank &amp; Rewards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support sheet"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-full flex items-center justify-center text-sky-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 space-y-5 overflow-y-auto mobile-scroll">
          {/* Quick Ticket Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <h3 className="font-display text-sm font-semibold text-white">
              Message Support Team
            </h3>

            <div>
              <label
                htmlFor="support-topic"
                className="block text-xs text-sky-200/75 mb-1.5"
              >
                Topic
              </label>
              <select
                id="support-topic"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm text-white focus:outline-none focus:border-sky-400"
              >
                <option value="UPI / Bank Withdrawal Help">
                  UPI / Bank Withdrawal Help
                </option>
                <option value="Watch Ads Reward Credit">
                  Watch Ads Reward Credit
                </option>
                <option value="Account & Profile Verification">
                  Account & Profile Verification
                </option>
                <option value="General Inquiry">General Inquiry</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="support-msg"
                className="block text-xs text-sky-200/75 mb-1.5"
              >
                Describe your issue
              </label>
              <textarea
                id="support-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your UPI ID, transaction issue, or question..."
                className="w-full p-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm text-white placeholder:text-sky-200/40 focus:outline-none focus:border-sky-400 resize-none"
              />
            </div>

            {feedback && (
              <div
                className={`flex items-start gap-2.5 p-3 rounded-xl text-xs ${
                  feedback.type === 'ok'
                    ? 'bg-sky-500/15 text-sky-100 border border-sky-300/25'
                    : 'bg-rose-500/15 text-rose-100 border border-rose-300/25'
                }`}
              >
                {feedback.type === 'ok' && (
                  <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="watch-ads-cta w-full h-12 rounded-2xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send to 24x7 Support'}
            </button>
          </form>

          {/* Recent Support Tickets */}
          {tickets.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-sky-200/12">
              <h3 className="font-display text-sm font-semibold text-white">
                Your Recent Requests
              </h3>
              <div className="divide-y divide-sky-200/10">
                {tickets.slice(0, 3).map((t) => (
                  <div key={t.id} className="py-2.5">
                    <p className="text-sm font-medium text-white">{t.subject}</p>
                    <p className="text-xs text-sky-200/70 mt-0.5 line-clamp-2">
                      {t.message}
                    </p>
                    <p className="text-[11px] text-sky-300/80 mt-1">
                      Open · {new Date(t.createdAtMs).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick FAQs */}
          <div className="space-y-2 pt-2 border-t border-sky-200/12">
            <h3 className="font-display text-sm font-semibold text-white">
              Quick Answers
            </h3>
            <div className="divide-y divide-sky-200/10">
              {SUPPORT_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.question} className="py-2">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left text-sm font-medium text-sky-50 hover:text-white cursor-pointer"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-sky-300 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="text-xs text-sky-200/75 leading-relaxed pb-2 pr-6">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
