/**
 * CricSphere Safe Storage Utility
 * Provides resilient, crash-proof storage access across all browser iframes,
 * sandboxed environments, restricted cookies, and Node.js SSR environments.
 */
class SafeStorage {
  private memoryMap = new Map<string, string>();

  public isAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const testKey = '__cs_test_storage__';
      window.localStorage.setItem(testKey, testKey);
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  public getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        const val = window.localStorage.getItem(key);
        if (val !== null) return val;
      }
    } catch {
      // In sandboxed iframes, window.localStorage access may throw SecurityError
    }
    return this.memoryMap.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Quota exceeded or iframe security restriction
    }
    this.memoryMap.set(key, value);
  }

  public removeItem(key: string): void {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Silent fallback
    }
    this.memoryMap.delete(key);
  }

  public clear(): void {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        window.localStorage.clear();
      }
    } catch {}
    this.memoryMap.clear();
  }
}

export const safeStorage = new SafeStorage();
