import { useEffect, useState } from 'react';
import type { UserAccount } from '../types';
import type { BroadcastFeatureKey, UserBroadcastAccessSummary } from '../types/broadcastAccess';
import { authService } from '../services/authService';
import { broadcastAccessService } from '../services/broadcastAccessService';
import { canAccessBroadcast, isAppAdmin } from '../utils/rbac';

export function useBroadcastAccess(user: UserAccount | null): {
  access: UserBroadcastAccessSummary | null;
  hasActiveAccess: boolean;
  isObsLinkOnly: boolean;
  allowedFeatures: BroadcastFeatureKey[];
  hasFeature: (key: BroadcastFeatureKey) => boolean;
} {
  const userId = user?.id || null;
  const [access, setAccess] = useState<UserBroadcastAccessSummary | null>(() =>
    userId ? broadcastAccessService.getCachedAccess(userId) : null
  );

  const hasLiveSession = Boolean(userId && (!user?.offlineSession || authService.getToken()));

  useEffect(() => {
    let active = true;
    const syncFromCache = () => {
      if (!active) return;
      setAccess(userId ? broadcastAccessService.getCachedAccess(userId) : null);
    };

    const unsub = broadcastAccessService.subscribe(syncFromCache);

    if (userId && hasLiveSession) {
      broadcastAccessService.ensureLoaded(userId).then((res) => {
        if (active && res) setAccess(res);
      });
    } else if (!userId) {
      setAccess(null);
    }

    return () => {
      active = false;
      unsub();
    };
  }, [userId, hasLiveSession]);

  const userIsAdmin = isAppAdmin(user);
  const now = Date.now();

  const activeFeatures: BroadcastFeatureKey[] = userIsAdmin
    ? ['obs_link_only', 'live_overlay', 'graphics_library', 'graphics_designer', 'autopilot_ads', 'screens_health']
    : (() => {
        if (!access || !access.hasAnyAccess) return [];
        const set = new Set<BroadcastFeatureKey>();
        for (const g of access.activeGrants || []) {
          if (g.status !== 'ACTIVE') continue;
          if (g.expiresAt) {
            const expMs = new Date(g.expiresAt).getTime();
            if (!Number.isFinite(expMs) || expMs <= now) continue;
          }
          for (const f of g.allowedFeatures || []) {
            set.add(f);
          }
        }
        return Array.from(set);
      })();

  const hasActiveAccess =
    userIsAdmin || canAccessBroadcast(user) || activeFeatures.length > 0;
  const isObsLinkOnly =
    !userIsAdmin && activeFeatures.length === 1 && activeFeatures[0] === 'obs_link_only';

  return {
    access,
    hasActiveAccess,
    isObsLinkOnly,
    allowedFeatures: activeFeatures,
    hasFeature: (key: BroadcastFeatureKey) => userIsAdmin || activeFeatures.includes(key),
  };
}
