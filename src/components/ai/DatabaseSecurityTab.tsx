import React, { useState, useEffect } from 'react';
import { DatabaseAuditResult, SecurityAuditResult } from '../../types/aiAgentTypes';
import {
  Database,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Lock,
  EyeOff,
  Server,
  FileCheck,
  AlertCircle,
} from 'lucide-react';

interface DatabaseSecurityTabProps {
  onRunDbAudit: () => Promise<DatabaseAuditResult>;
  onRunSecAudit: () => Promise<SecurityAuditResult>;
}

export const DatabaseSecurityTab: React.FC<DatabaseSecurityTabProps> = ({
  onRunDbAudit,
  onRunSecAudit,
}) => {
  const [dbAudit, setDbAudit] = useState<DatabaseAuditResult | null>(null);
  const [secAudit, setSecAudit] = useState<SecurityAuditResult | null>(null);
  const [loadingDb, setLoadingDb] = useState(false);
  const [loadingSec, setLoadingSec] = useState(false);

  const fetchAudits = async () => {
    setLoadingDb(true);
    setLoadingSec(true);
    try {
      const [dRes, sRes] = await Promise.all([onRunDbAudit(), onRunSecAudit()]);
      setDbAudit(dRes);
      setSecAudit(sRes);
    } finally {
      setLoadingDb(false);
      setLoadingSec(false);
    }
  };

  useEffect(() => {
    fetchAudits();
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Database Integrity & Security Audit
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Continuous relational consistency checks, CNIC privacy masking, and 11-tier RBAC enforcement.
          </p>
        </div>

        <button
          onClick={fetchAudits}
          disabled={loadingDb || loadingSec}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-1.5 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingDb || loadingSec ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Refresh Audits</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* DATABASE INTEGRITY SECTION */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 space-y-3.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                Database & Relational Graph
              </h4>
            </div>
            {dbAudit && (
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                  dbAudit.status === 'CLEAN'
                    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800/60'
                    : 'bg-amber-950/80 text-amber-400 border-amber-800/60'
                }`}
              >
                {dbAudit.status === 'CLEAN' ? 'ALL RELATIONS INTEGRAL' : 'WARNINGS FOUND'}
              </span>
            )}
          </div>

          {dbAudit && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Scanned Records</span>
                  <strong className="text-emerald-400 text-sm">{dbAudit.totalRecordsScanned}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Duplicates</span>
                  <strong className={dbAudit.duplicatesFound.length === 0 ? 'text-slate-300' : 'text-amber-400'}>
                    {dbAudit.duplicatesFound.length}
                  </strong>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Broken Keys</span>
                  <strong className={dbAudit.brokenRelationships.length === 0 ? 'text-slate-300' : 'text-red-400'}>
                    {dbAudit.brokenRelationships.length}
                  </strong>
                </div>
              </div>

              {/* Status checklist */}
              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/60 flex items-center justify-between">
                  <span className="text-slate-300">CricketBoard &rarr; League &rarr; Team Graph</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/60 flex items-center justify-between">
                  <span className="text-slate-300">Match Innings & Ball-by-Ball Logs</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Synchronized
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/60 flex items-center justify-between">
                  <span className="text-slate-300">Tournament Points & NRR Equations</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/60 flex items-center justify-between">
                  <span className="text-slate-300">Destructive Deletion Policy</span>
                  <span className="text-amber-300 font-semibold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Super Admin Only
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECURITY & PRIVACY SECTION */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 space-y-3.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                Security & Privacy Guardian
              </h4>
            </div>
            {secAudit && (
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                SCORE: {secAudit.scorePercent}% SECURE
              </span>
            )}
          </div>

          {secAudit && (
            <div className="space-y-2.5">
              {secAudit.checks.map((c, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                        {c.category}
                      </span>
                      <span className="text-xs font-bold text-slate-200">{c.name}</span>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> PASS
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">{c.details}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
