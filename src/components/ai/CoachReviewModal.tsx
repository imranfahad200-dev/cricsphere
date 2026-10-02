import React, { useState } from 'react';
import { PlayerAnalysisSession, CoachReviewModification, EvidenceFirstFinding } from '../../types/aiCoachTypes';
import { CheckCircle2, Edit3, XCircle, AlertTriangle, Sparkles, X, Target } from 'lucide-react';

interface CoachReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: PlayerAnalysisSession;
  currentCoachName?: string;
  onSaveReview: (review: CoachReviewModification) => void;
}

export const CoachReviewModal: React.FC<CoachReviewModalProps> = ({
  isOpen,
  onClose,
  session,
  currentCoachName = 'Academy Head Coach',
  onSaveReview,
}) => {
  const [status, setStatus] = useState<'COACH_APPROVED' | 'MODIFIED_BY_COACH' | 'REJECTED'>(
    session.coachReviewStatus === 'PENDING_REVIEW' ? 'COACH_APPROVED' : session.coachReviewStatus
  );
  const [coachNotes, setCoachNotes] = useState(
    session.coachFeedback || 'Technique verified against biomechanical standards. Prescribed drills added to player training plan.'
  );
  const [selectedFindingIds, setSelectedFindingIds] = useState<string[]>(
    session.findings.map((f) => f.id)
  );
  const [customCue, setCustomCue] = useState('');
  const [customDrill, setCustomDrill] = useState('');
  const [customTarget, setCustomTarget] = useState('');

  if (!isOpen) return null;

  const toggleFinding = (id: string) => {
    setSelectedFindingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const modification: CoachReviewModification = {
      status,
      approvedFindingsIds: selectedFindingIds,
      coachNotes,
      customTarget: customTarget.trim() || undefined,
      customDrill: customDrill.trim() || undefined,
      reviewedBy: currentCoachName,
    };

    onSaveReview(modification);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl p-5 my-6 text-xs text-white space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-950 font-black">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Coach Technical Review & Endorsement</h3>
              <p className="text-[11px] text-slate-400">
                Player: {session.playerName} ({session.skill} • {session.subSkillOrShotType})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-950">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Review Decision Buttons */}
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1.5">Coach Decision</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus('COACH_APPROVED')}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                  status === 'COACH_APPROVED'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve Findings</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('MODIFIED_BY_COACH')}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                  status === 'MODIFIED_BY_COACH'
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Modify / Tune</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('REJECTED')}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                  status === 'REJECTED'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-950'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject Analysis</span>
              </button>
            </div>
          </div>

          {/* Findings Acceptance Checkboxes */}
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              Confirm & Endorse Specific Findings ({selectedFindingIds.length}/{session.findings.length} selected)
            </label>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {session.findings.map((f) => (
                <div
                  key={f.id}
                  onClick={() => toggleFinding(f.id)}
                  className={`p-2.5 rounded-xl border cursor-pointer transition flex items-start gap-2.5 ${
                    selectedFindingIds.includes(f.id)
                      ? 'bg-slate-950 border-emerald-500/40 text-slate-200'
                      : 'bg-slate-950/40 border-slate-800/60 text-slate-500 opacity-60'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedFindingIds.includes(f.id)}
                    onChange={() => {}}
                    className="mt-0.5 rounded accent-emerald-500"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white truncate">{f.subPhase}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 font-semibold">
                        {f.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{f.directObservation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Coach Custom Notes */}
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              Head Coach Technical Observations & Directives
            </label>
            <textarea
              rows={3}
              value={coachNotes}
              onChange={(e) => setCoachNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              placeholder="Add tailored instructions or physical training cues for the player..."
            />
          </div>

          {/* Optional Custom Target / Drill additions */}
          {status === 'MODIFIED_BY_COACH' && (
            <div className="p-3 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 space-y-2">
              <span className="text-[11px] font-bold text-cyan-300 block">Coach Directives & Target Override</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Custom Corrective Cue</label>
                  <input
                    type="text"
                    value={customCue}
                    onChange={(e) => setCustomCue(e.target.value)}
                    placeholder="e.g. Keep front toe pointing to mid-off"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Custom Target Metric</label>
                  <input
                    type="text"
                    value={customTarget}
                    onChange={(e) => setCustomTarget(e.target.value)}
                    placeholder="e.g. 15/18 balls in target cone"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-[11px] text-slate-500">Reviewer: {currentCoachName}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-md shadow-emerald-950"
              >
                Save Review & Update Plan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
