import { useState, useEffect } from 'react';
import { themeService } from '../services/themeService';
import { ThemeDefinition, AppGlobalSettings, AppThemeId } from '../types/aiAgentTypes';

export function useAppTheme() {
  const [theme, setTheme] = useState<ThemeDefinition>(() => themeService.getActiveTheme());
  const [settings, setSettings] = useState<AppGlobalSettings | null>(() => themeService.getGlobalSettings());
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    themeService.fetchServerConfig().then((cfg) => {
      if (cfg) setSettings(cfg);
    });

    const unsubscribe = themeService.subscribe((t, s) => {
      setTheme(t);
      if (s) setSettings(s);
    });

    return unsubscribe;
  }, []);

  const changeTheme = async (themeId: AppThemeId, adminUser?: string) => {
    setIsApplying(true);
    try {
      const ok = await themeService.applyTheme(themeId, adminUser);
      return ok;
    } finally {
      setIsApplying(false);
    }
  };

  return {
    theme,
    settings,
    activeThemeId: theme.id,
    availableThemes: themeService.getAvailableThemes(),
    changeTheme,
    isApplying,
  };
}
