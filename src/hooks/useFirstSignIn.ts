import { useEffect, useRef } from 'react';
import { seedDefaultCategories } from '../lib/seedCategories';

/**
 * Triggers category seeding when a user signs in.
 * seedDefaultCategories is idempotent — safe to call on every sign-in.
 */
export function useFirstSignIn(userId: string | null) {
  const seededForUser = useRef<string | null>(null);

  useEffect(() => {
    if (!userId || seededForUser.current === userId) return;
    seededForUser.current = userId;
    seedDefaultCategories(userId).catch((err) => {
      console.error('[useFirstSignIn] Seed failed:', err);
    });
  }, [userId]);
}
