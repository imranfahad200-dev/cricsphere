import React, { useEffect, useMemo, useState } from 'react';
import {
  BoardKnockoutConfig,
  BoardKnockoutPairingRule,
  BoardKnockoutSlotRef,
  BoardPool,
  CricketMatch,
  UserAccount,
} from '../types';
import { boardService } from '../services/boardService';
import { cricketEngine } from '../services/cricketEngine';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  Save,
  Shield,
  Trophy,
} from 'lucide-react';

interface BoardKnockoutRulesPanelProps {
  competitionId: string;
  user: UserAccount | null;
  canEditRules: boolean;
  onMatchesGenerated?: (created: CricketMatch[]) => void;
  onOpenSchedule?: () => void;
}

const selectCls =
  'w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-xs font-semibold text-[var(--cs-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]';

function encodeSlotValue(slot: BoardKnockoutSlotRef): string {
  if (slot.kind === 'POOL_POS') {
    return `POOL:${slot.poolId || ''}:${slot.position || 1}`;
  }
  return `WIN:${slot.sourceRuleId || ''}`;
}

function decodeSlotValue(val: string): BoardKnockoutSlotRef {
  if (val.startsWith('POOL:')) {
    const [, poolId, posStr] = val.split(':');
    return { kind: 'POOL_POS', poolId, position: Number(posStr) || 1 };
  }
  const sourceRuleId = val.replace(/^WIN:/, '');
  return { kind: 'MATCH_WINNER', sourceRuleId };
}

export const BoardKnockoutRulesPanel: React.FC<BoardKnockoutRulesPanelProps> = ({
  competitionId,
  user,
  canEditRules,
  onMatchesGenerated,
  onOpenSchedule,
}) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const [draftConfig, setDraftConfig] = useState<BoardKnockoutConfig | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    const unsubB = boardService.subscribe(() => setRefreshTick((v) => v + 1));
    const unsubM = cricketEngine.subscribe(() => setRefreshTick((v) => v + 1));
    return () => {
      unsubB();
      unsubM();
    };
  }, []);

  const status = useMemo(
    () => boardService.getKnockoutStatus(competitionId),
    [competitionId, refreshTick]
  );

  // Sync draft when competition or pool count changes and user hasn't approved yet
  useEffect(() => {
    if (!status.config) return;
    setDraftConfig((prev) => {
      if (
        prev &&
        prev.poolCountSnapshot === status.pools.length &&
        prev.rules.length === status.config.rules.length
      ) {
        return prev;
      }
      return JSON.parse(JSON.stringify(status.config)) as BoardKnockoutConfig;
    });
  }, [competitionId, status.pools.length, status.config.updatedAt, status.config.rules.length]);

  const activePools: BoardPool[] = status.pools.map((p) => p.pool);
  const activeConfig = draftConfig || status.config;

  const groupedStages = useMemo(() => {
    const order = ['PRE_QF', 'QF', 'SF', 'FINAL'] as const;
    return order
      .map((stageKey) => ({
        stageKey,
        rules: activeConfig.rules.filter((r) => r.stageKey === stageKey),
      }))
      .filter((g) => g.rules.length > 0);
  }, [activeConfig.rules]);

  const poolSlotOptions = useMemo(() => {
    const opts: Array<{ value: string; label: string }> = [];
    activePools.forEach((pool) => {
      const qualifiers = Math.max(2, pool.qualifiersCount || 2);
      for (let pos = 1; pos <= Math.min(qualifiers, 2); pos++) {
        opts.push({
          value: `POOL:${pool.id}:${pos}`,
          label: `${pool.poolName} · ${pos === 1 ? 'Winner (1st)' : 'Runner-up (2nd)'}`,
        });
      }
    });
    return opts;
  }, [activePools]);

  if (!competitionId || status.pools.length < 2) {
    return null;
  }

  const getAllowedSlotOptions = (stageKey: BoardKnockoutPairingRule['stageKey']) => {
    const stageRank = { PRE_QF: 1, QF: 2, SF: 3, FINAL: 4 };
    const currentRank = stageRank[stageKey];
    const earlierWinnerOpts = activeConfig.rules
      .filter((r) => stageRank[r.stageKey] < currentRank)
      .map((r) => ({
        value: `WIN:${r.id}`,
        label: `Winner of ${r.label}`,
      }));

    if (earlierWinnerOpts.length === 0) {
      return poolSlotOptions;
    }
    return [...earlierWinnerOpts, ...poolSlotOptions];
  };

  const handleSlotChange = (
    ruleId: string,
    side: 'slotA' | 'slotB',
    nextVal: string
  ) => {
    const decoded = decodeSlotValue(nextVal);
    setDraftConfig((prev) => {
      const base = prev || (JSON.parse(JSON.stringify(status.config)) as BoardKnockoutConfig);
      return {
        ...base,
        rules: base.rules.map((r) =>
          r.id === ruleId ? { ...r, [side]: decoded } : r
        ),
      };
    });
  };

  const handleResetDefaults = () => {
    const fresh = boardService.generateDefaultKnockoutConfig(competitionId);
    setDraftConfig(fresh);
    setMessage({
      type: 'info',
      text: 'Default bracket pairings loaded. Click Save Rules to apply.',
    });
  };

  const handleSaveRules = () => {
    if (!user || !canEditRules) return;
    setMessage(null);
    try {
      const result = boardService.saveKnockoutRules(competitionId, activeConfig, user);
      setRefreshTick((v) => v + 1);
      if (result.createdMatches.length > 0) {
        setMessage({
          type: 'success',
          text: `Rules saved! ${result.createdMatches.length} next-round ${
            result.createdMatches.length === 1 ? 'match' : 'matches'
          } added to the Schedule list.`,
        });
        onMatchesGenerated?.(result.createdMatches);
      } else if (status.allPoolsCleared) {
        setMessage({
          type: 'success',
          text: 'Knockout rules saved and active. Any completed round winners automatically advance.',
        });
      } else {
        setMessage({
          type: 'success',
          text: `Knockout rules saved. Next round matches will auto-generate once all ${status.pools.length} pools finish.`,
        });
      }
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err?.message || 'Unable to save knockout rules.',
      });
    }
  };

  return (
    <section className="p-4 sm:p-5 bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl space-y-4 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--cs-border)]">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[var(--cs-accent)]/15 border border-[var(--cs-accent)]/35 flex items-center justify-center text-[var(--cs-accent)] shrink-0">
            <GitBranch className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--cs-text)] flex items-center gap-2 flex-wrap">
              <span>Knockout Stage Rules</span>
              {status.rulesApproved && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/35 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Active</span>
                </span>
              )}
            </h3>
            <p className="text-xs text-[var(--cs-text-secondary)] mt-0.5">
              {status.pools.length} Pools: {status.stageChain.join(' → ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-2.5 py-1 rounded-xl text-[11px] font-mono tabular-nums font-bold border ${
              status.allPoolsCleared
                ? 'bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border-[var(--cs-accent)]/35'
                : 'bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] border-[var(--cs-border)]'
            }`}
          >
            {status.clearedPoolsCount}/{status.pools.length} Pools Cleared
          </span>

          {canEditRules && (
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-3 py-1.5 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {message && (
        <div
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            message.type === 'success'
              ? 'bg-[var(--cs-accent)]/12 border-[var(--cs-accent)]/40 text-[var(--cs-accent)]'
              : message.type === 'error'
              ? 'bg-rose-500/12 border-rose-500/40 text-rose-600 dark:text-rose-300'
              : 'bg-[var(--cs-surface-2)] border-[var(--cs-border-strong)] text-[var(--cs-text)]'
          }`}
        >
          <span>{message.text}</span>
          {message.type === 'success' && onOpenSchedule && (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="text-xs font-extrabold underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Open Schedule</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Stage-by-Stage Rules Editor */}
      <div className="space-y-4">
        {groupedStages.map((group) => (
          <div key={group.stageKey} className="space-y-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--cs-text)]">
                {group.rules[0].stageName}
              </h4>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {group.rules.map((rule) => {
                const linkedMatch = status.matchesByRuleId[rule.id];
                const slotOpts = getAllowedSlotOptions(rule.stageKey);

                return (
                  <div
                    key={rule.id}
                    className="p-3 rounded-2xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] flex flex-col lg:flex-row lg:items-center gap-2.5"
                  >
                    <div className="min-w-[125px] shrink-0">
                      <span className="text-xs font-extrabold text-[var(--cs-text)]">
                        {rule.label}
                      </span>
                      {linkedMatch && (
                        <span className="block text-[10px] font-bold text-[var(--cs-accent)]">
                          {linkedMatch.status === 'Completed' && linkedMatch.result
                            ? linkedMatch.result.summaryText
                            : `${linkedMatch.teamA.shortName} vs ${linkedMatch.teamB.shortName} · ${linkedMatch.status}`}
                        </span>
                      )}
                    </div>

                    {canEditRules && !linkedMatch ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                        <select
                          value={encodeSlotValue(rule.slotA)}
                          onChange={(e) => handleSlotChange(rule.id, 'slotA', e.target.value)}
                          className={selectCls}
                        >
                          {slotOpts.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <span className="text-[11px] font-black text-[var(--cs-text-muted)] text-center uppercase">
                          vs
                        </span>

                        <select
                          value={encodeSlotValue(rule.slotB)}
                          onChange={(e) => handleSlotChange(rule.id, 'slotB', e.target.value)}
                          className={selectCls}
                        >
                          {slotOpts.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--cs-text-secondary)]">
                        <span className="px-2.5 py-1 rounded-lg bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[var(--cs-text)]">
                          {linkedMatch
                            ? linkedMatch.teamA.teamName
                            : boardService.formatKnockoutSlotLabel(
                                rule.slotA,
                                activePools,
                                activeConfig.rules
                              )}
                        </span>
                        <span className="text-[10px] font-black text-[var(--cs-text-muted)]">VS</span>
                        <span className="px-2.5 py-1 rounded-lg bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[var(--cs-text)]">
                          {linkedMatch
                            ? linkedMatch.teamB.teamName
                            : boardService.formatKnockoutSlotLabel(
                                rule.slotB,
                                activePools,
                                activeConfig.rules
                              )}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Save / Auto-Generate Footer */}
      {canEditRules ? (
        <div className="pt-3 border-t border-[var(--cs-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[11px] text-[var(--cs-text-muted)] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[var(--cs-accent)] shrink-0" />
            <span>
              Matches auto-generate in Schedule once rules are saved and all pools are cleared.
            </span>
          </p>

          <button
            type="button"
            onClick={handleSaveRules}
            className="px-4 py-2 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {status.allPoolsCleared
                ? 'Save Rules & Generate Matches'
                : 'Save Knockout Rules'}
            </span>
          </button>
        </div>
      ) : (
        !status.rulesApproved && (
          <p className="text-[11px] text-[var(--cs-text-muted)] pt-2 border-t border-[var(--cs-border)]">
            Waiting for App Admin or Board Officials to confirm the knockout matchup rules.
          </p>
        )
      )}
    </section>
  );
};
