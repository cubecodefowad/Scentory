"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Conversation,
  JournalEntry,
  Ownership,
  Preferences,
  WishlistItem,
} from "./types";

const STORAGE_KEY = "scentory.state.v1";
const THEME_KEY = "scentory.theme";

export const DEFAULT_PREFERENCES: Preferences = {
  families: [],
  notes: [],
  accords: [],
  dislikedNotes: [],
  dislikedAccords: [],
  dislikedFamilies: [],
  excludedBrands: [],
  concentration: null,
  budget: null,
  currency: "SAR",
  city: "Riyadh",
  personalisation: true,
  newsletter: false,
  likedIds: [],
  dislikedIds: [],
};

type State = {
  onboarded: boolean;
  profile: { name: string; email: string; language: string };
  prefs: Preferences;
  collection: Ownership[];
  wishlist: WishlistItem[];
  journal: JournalEntry[];
  conversations: Conversation[];
  recent: string[];
  theme: "light" | "dark";
};

const INITIAL: State = {
  onboarded: false,
  profile: { name: "", email: "", language: "English" },
  prefs: DEFAULT_PREFERENCES,
  collection: [],
  wishlist: [],
  journal: [],
  conversations: [],
  recent: [],
  theme: "light",
};

type Store = State & {
  ready: boolean;
  ownedIds: string[];
  setProfile: (patch: Partial<State["profile"]>) => void;
  setPrefs: (patch: Partial<Preferences>) => void;
  togglePref: (
    key:
      | "families"
      | "notes"
      | "accords"
      | "dislikedNotes"
      | "dislikedAccords"
      | "dislikedFamilies"
      | "excludedBrands"
      | "likedIds"
      | "dislikedIds",
    value: string,
  ) => void;
  completeOnboarding: (patch?: Partial<Preferences>, name?: string) => void;
  addOwnership: (item: Omit<Ownership, "id" | "createdAt">) => void;
  updateOwnership: (id: string, patch: Partial<Ownership>) => void;
  removeOwnership: (id: string) => void;
  addWishlist: (item: Omit<WishlistItem, "id" | "createdAt">) => void;
  updateWishlist: (id: string, patch: Partial<WishlistItem>) => void;
  removeWishlist: (id: string) => void;
  addJournal: (entry: Omit<JournalEntry, "id" | "createdAt">) => void;
  removeJournal: (id: string) => void;
  saveConversation: (conversation: Conversation) => void;
  clearConversations: () => void;
  viewFragrance: (id: string) => void;
  toggleTheme: () => void;
  resetAll: () => void;
};

const StoreContext = createContext<Store | null>(null);

function loadState(): State {
  if (typeof window === "undefined") return INITIAL;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL;
    const parsed = JSON.parse(raw) as Partial<State>;
    return {
      ...INITIAL,
      ...parsed,
      profile: { ...INITIAL.profile, ...parsed.profile },
      prefs: { ...DEFAULT_PREFERENCES, ...parsed.prefs },
      collection: parsed.collection ?? [],
      wishlist: parsed.wishlist ?? [],
      journal: parsed.journal ?? [],
      conversations: parsed.conversations ?? [],
      recent: parsed.recent ?? [],
      theme: parsed.theme === "dark" ? "dark" : "light",
    };
  } catch {
    return INITIAL;
  }
}

export function ScentoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(INITIAL);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loaded = loadState();
    setState(loaded);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.localStorage.setItem(THEME_KEY, state.theme);
    } catch {
      /* Storage can be full or blocked; the session still works. */
    }
  }, [state, ready]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  const setProfile = useCallback((patch: Partial<State["profile"]>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const setPrefs = useCallback((patch: Partial<Preferences>) => {
    setState((prev) => ({ ...prev, prefs: { ...prev.prefs, ...patch } }));
  }, []);

  const togglePref = useCallback<Store["togglePref"]>((key, value) => {
    setState((prev) => {
      const list = prev.prefs[key];
      const next = list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value];
      return { ...prev, prefs: { ...prev.prefs, [key]: next } };
    });
  }, []);

  const completeOnboarding = useCallback((patch?: Partial<Preferences>, name?: string) => {
    setState((prev) => ({
      ...prev,
      onboarded: true,
      prefs: { ...prev.prefs, ...patch },
      profile: { ...prev.profile, name: name ?? prev.profile.name },
    }));
  }, []);

  const addOwnership = useCallback<Store["addOwnership"]>((item) => {
    setState((prev) => ({
      ...prev,
      collection: [
        {
          ...item,
          id: `own_${Math.random().toString(36).slice(2, 9)}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.collection,
      ],
    }));
  }, []);

  const updateOwnership = useCallback<Store["updateOwnership"]>((id, patch) => {
    setState((prev) => ({
      ...prev,
      collection: prev.collection.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }, []);

  const removeOwnership = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      collection: prev.collection.filter((item) => item.id !== id),
    }));
  }, []);

  const addWishlist = useCallback<Store["addWishlist"]>((item) => {
    setState((prev) => ({
      ...prev,
      wishlist: [
        {
          ...item,
          id: `wish_${Math.random().toString(36).slice(2, 9)}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.wishlist,
      ],
    }));
  }, []);

  const updateWishlist = useCallback<Store["updateWishlist"]>((id, patch) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }, []);

  const removeWishlist = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.filter((item) => item.id !== id),
    }));
  }, []);

  const addJournal = useCallback<Store["addJournal"]>((entry) => {
    setState((prev) => ({
      ...prev,
      journal: [
        {
          ...entry,
          id: `journal_${Math.random().toString(36).slice(2, 9)}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.journal,
      ],
    }));
  }, []);

  const removeJournal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journal: prev.journal.filter((entry) => entry.id !== id),
    }));
  }, []);

  const saveConversation = useCallback<Store["saveConversation"]>((conversation) => {
    setState((prev) => {
      const exists = prev.conversations.some((item) => item.id === conversation.id);
      return {
        ...prev,
        conversations: exists
          ? prev.conversations.map((item) =>
              item.id === conversation.id ? conversation : item,
            )
          : [conversation, ...prev.conversations].slice(0, 20),
      };
    });
  }, []);

  const clearConversations = useCallback(() => {
    setState((prev) => ({ ...prev, conversations: [] }));
  }, []);

  const viewFragrance = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recent: [id, ...prev.recent.filter((item) => item !== id)].slice(0, 8),
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === "dark" ? "light" : "dark" }));
  }, []);

  const resetAll = useCallback(() => {
    setState(INITIAL);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const ownedIds = useMemo(
    () => Array.from(new Set(state.collection.map((item) => item.fragranceId))),
    [state.collection],
  );

  const value = useMemo<Store>(
    () => ({
      ...state,
      ready,
      ownedIds,
      setProfile,
      setPrefs,
      togglePref,
      completeOnboarding,
      addOwnership,
      updateOwnership,
      removeOwnership,
      addWishlist,
      updateWishlist,
      removeWishlist,
      addJournal,
      removeJournal,
      saveConversation,
      clearConversations,
      viewFragrance,
      toggleTheme,
      resetAll,
    }),
    [
      state,
      ready,
      ownedIds,
      setProfile,
      setPrefs,
      togglePref,
      completeOnboarding,
      addOwnership,
      updateOwnership,
      removeOwnership,
      addWishlist,
      updateWishlist,
      removeWishlist,
      addJournal,
      removeJournal,
      saveConversation,
      clearConversations,
      viewFragrance,
      toggleTheme,
      resetAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useScentory(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useScentory must be used inside ScentoryProvider");
  return store;
}
