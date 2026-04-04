import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppearanceMode = 'system' | 'light' | 'dark';

export interface SettingsState {
  currency: string;
  appearance: AppearanceMode;
  setCurrency: (currency: string) => void;
  setAppearance: (mode: AppearanceMode) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      currency: 'USD',
      appearance: 'system',
      setCurrency: (currency) => set({ currency }),
      setAppearance: (appearance) => set({ appearance }),
    }),
    {
      name: 'trackoon-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ currency: state.currency, appearance: state.appearance }),
    }
  )
);
