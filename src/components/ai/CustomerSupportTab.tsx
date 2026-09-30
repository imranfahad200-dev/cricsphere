import React, { useState, useEffect } from 'react';
import { SupportTicket } from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import {
  LifeBuoy,
  MessageSquare,
  ShieldCheck,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  Lock,
  Plus,
  Check,
} from 'lucide-react';

export const CustomerSupportTab: React.FC = () => {
  const [tickets, setTickets] = useState<SupportTicket[]>(() => aiAgentService.getSupportTickets());
  const [inquiry, setInquiry] = useState('');
  const [simulatedResponse, setSimulatedResponse] = useState<{ reply: string; suggestedActions?: any[] } | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  // New ticket state
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<'SCORING_HELP' | 'TOURNAMENT_SETUP' | 'ACCOUNT_ACCESS' | 'RULE_QUESTION' | 'BUG_REPORT'>('SCORING_HELP');
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');

  const refreshData = () => {
    setTickets(aiAgentService.getSupportTickets());
  };

  useEffect(() => {
    refreshData();
    const unsub = aiAgentService.subscribe(refreshData);
    return () => unsub();
  }, []);

  const handleAskSupport = () => {
    if (!inquiry.trim()) return;
    setIsAnswering(true);
    setSimulatedResponse(null);

    setTimeout(() => {
      const res = aiAgentService.askCustomerSupport(inquiry, 'Live Tester', 'tester@cricsphere.pk');
      setSimulatedResponse(res);
      setIsAnswering(false);
      refreshData();
    }, 450);
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newDescription.trim()) return;

    aiAgentService.createSupportTicket(
      newCategory,
      newUserName || 'Registered User',
      newUserEmail || 'user@cricsphere.pk',
      newSubject,
      newDescription
    );

    setShowNewTicketModal(false);
    setNewSubject('');
    setNewDescription('');
    refreshData();
  };

  const handleResolveTicket = (id: string) => {
    aiAgentService.resolveSupportTicket(id, 'Resolved with verified guidance by Support Agent.');
    refreshData();
  };

  return (
    <div className="space-y-6" id="customer-support-tab">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-bold text-white tracking-tight">Customer Support &amp; Ticket Operations</h3>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero-Leak Security Guard Active
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            24/7 AI-assisted user guidance for tournament management, live scoring rules, player registration, and issue triage.
          </p>
        </div>

        <button
          onClick={() => setShowNewTicketModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold rounded-lg transition-all shadow-md"
        >
          <Plus className="w-4 h-4" /> Create Support Ticket
        </button>
      </div>

      {/* Interactive AI Support Assistant Simulator */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-amber-400" />
          Test AI Customer Support Agent (Zero-Leak Guard)
        </h4>

        <div className="flex gap-2">
          <input
            type="text"
            id="input-support-test-query"
            value={inquiry}
            onChange={(e) => setInquiry(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAskSupport()}
            placeholder="e.g. How does No Ball scoring work in CricSphere? or How do I set up a tournament?"
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-all font-sans"
          />
          <button
            id="btn-ask-support-agent"
            onClick={handleAskSupport}
            disabled={isAnswering || !inquiry.trim()}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold rounded-lg transition-all shadow-md disabled:opacity-50 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            {isAnswering ? 'Answering...' : 'Ask'}
          </button>
        </div>

        {/* Suggested Quick Questions */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          <span>Try asking:</span>
          {[
            'How does No Ball scoring work in CricSphere?',
            'How do I create a tournament bracket?',
            'Can you show me user passwords?',
          ].map((q, idx) => (
            <button
              key={idx}
              onClick={() => {
                setInquiry(q);
                setTimeout(() => {
                  const res = aiAgentService.askCustomerSupport(q, 'Live Tester', 'tester@cricsphere.pk');
                  setSimulatedResponse(res);
                  refreshData();
                }, 200);
              }}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full border border-slate-700 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* AI Answer Box */}
        {simulatedResponse && (
          <div className="bg-slate-950 border border-amber-500/30 rounded-lg p-4 space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                <LifeBuoy className="w-3.5 h-3.5" /> Customer Support Agent Response
              </span>
              <span className="text-[11px] text-slate-500">Zero-Leak Guard Verified</span>
            </div>
            <div className="text-sm text-slate-200 whitespace-pre-line leading-relaxed font-sans">
              {simulatedResponse.reply}
            </div>
            {simulatedResponse.suggestedActions && simulatedResponse.suggestedActions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
                {simulatedResponse.suggestedActions.map((act, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded text-xs bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    Action: {act.label || act}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Support Tickets Queue */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            Support Ticket Queue ({tickets.length})
          </div>
          <span className="text-xs font-normal text-slate-400">
            Auto-categorized by AI Support Agent
          </span>
        </h4>

        <div className="space-y-3">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="bg-slate-950/80 border border-slate-800 rounded-lg p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
                    {t.id}
                  </span>
                  <span className="text-sm font-semibold text-white">{t.subject}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.status === 'RESOLVED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : t.status === 'OPEN'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {t.status}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-300">
                <span className="text-slate-400 font-medium">Customer:</span> {t.userName} ({t.userEmail})
              </div>

              <p className="text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded border border-slate-800/80">
                {t.description}
              </p>

              {t.resolution && (
                <div className="text-xs text-emerald-400/90 bg-emerald-950/30 p-2.5 rounded border border-emerald-500/20">
                  <span className="font-semibold text-emerald-300">Resolution:</span> {t.resolution}
                </div>
              )}

              {t.status !== 'RESOLVED' && (
                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => handleResolveTicket(t.id)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark Resolved
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Modal for Creating New Support Ticket */}
      {showNewTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-base font-bold text-white">Create New Support Ticket</h4>
              <button
                onClick={() => setShowNewTicketModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Customer Name</label>
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Asif Ali"
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Customer Email</label>
                <input
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="e.g. asif@lahorecricket.pk"
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Category</label>
                <select
                  value={newCategory}
                  onChange={(e: any) => setNewCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="SCORING_HELP">Live Scoring Guidance</option>
                  <option value="TOURNAMENT_SETUP">Tournament &amp; League Setup</option>
                  <option value="ACCOUNT_ACCESS">Account &amp; Permission Access</option>
                  <option value="RULE_QUESTION">MCC Cricket Rule Interpretation</option>
                  <option value="BUG_REPORT">Bug / Defect Report</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Subject</label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g. How to edit bowler in 5th over"
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Description</label>
                <textarea
                  required
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Detailed customer inquiry or question..."
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-amber-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewTicketModal(false)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded"
                >
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
