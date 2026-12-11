"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  deleteCollection,
  deleteFragranceRating,
  deleteJournal,
  deleteReview,
  deleteWishlist,
  insertCollection,
  insertJournal,
  insertWishlist,
  isUuid,
  loadRemote,
  moveLocalData,
  saveFragranceRating,
  savePreferences,
  saveProfile,
  saveReview,
  updateCollection,
  updateWishlist as updateWishlistRow,
  type MigrationChoice,
  type RemoteSnapshot,
} from "./supabase/data";
import { supabaseConfigured } from "./supabase/config";
import { getSupabase } from "./supabase/client";
import type {
  Conversation,
  JournalEntry,
  Ownership,
  Preferences,
  Review,
  WishlistItem,
} from "./types";

const STORAGE_KEY = "scentory.state.v1";
const THEME_KEY = "scentory.theme";
const MIGRATION_KEY = "scentory.migrate.v1";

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
  reviews: Review[];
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
  reviews: [],
  conversations: [],
  recent: [],
  theme: "light",
};

export type Account = {
  configured: boolean;
  email: string | null;
  userId: string | null;
  status: "local" | "syncing" | "synced";
};

export type ReviewInput = {
  fragranceId: string;
  rating: number;
  longevity: number | null;
  projection: number | null;
  sillage: number | null;
  wouldBuyAgain: boolean | null;
  occasion: string;
  text: string;
};

type Store = State & {
  ready: boolean;
  ownedIds: string[];
  account: Account;
  migrationPrompt: boolean;
  resolveMigration: (choice: MigrationChoice) => void;
  upsertReview: (input: ReviewInput) => void;
  removeReview: (id: string) => void;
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
      reviews: parsed.reviews ?? [],
      conversations: parsed.conversations ?? [],
      recent: parsed.recent ?? [],
      theme: parsed.theme === "dark" ? "dark" : "light",
    };
  } catch {
    return INITIAL;
  }
}

function readMigrationChoice(): MigrationChoice | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(MIGRATION_KEY);
  return value === "never" || value === "once" || value === "always" ? value : null;
}

export function ScentoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(INITIAL);
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account>({
    configured: supabaseConfigured,
    email: null,
    userId: null,
    status: "local",
  });
  const [migrationPrompt, setMigrationPrompt] = useState(false);

  const stateRef = useRef(state);
  const accountRef = useRef(account);
  const loadedForRef = useRef<string | null>(null);
  const pendingRef = useRef<{
    local: Pick<State, "collection" | "wishlist" | "journal" | "reviews">;
    remote: RemoteSnapshot;
  } | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    accountRef.current = account;
  }, [account]);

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

  // Session watch. With no Supabase values this effect does nothing.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const email = data.session?.user.email ?? null;
      setAccount((prev) => ({
        ...prev,
        email,
        userId: data.session?.user.id ?? null,
        status: email ? (prev.status === "synced" ? "synced" : "syncing") : "local",
      }));
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user.email ?? null;
      setAccount((prev) => ({
        ...prev,
        email,
        userId: session?.user.id ?? null,
        status: email ? "syncing" : "local",
      }));
      if (!email) {
        loadedForRef.current = null;
        pendingRef.current = null;
        setMigrationPrompt(false);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load the account rows once per signed-in email. Local data stays as a cache.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !account.email) {
      loadedForRef.current = null;
      return;
    }
    if (loadedForRef.current === account.email) return;
    loadedForRef.current = account.email;
    let active = true;

    void (async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user || !active) return;
      const remote = await loadRemote(supabase, user.id);
      if (!active) return;
      const local = stateRef.current;

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          name: remote.profileName || prev.profile.name,
          email: user.email ?? prev.profile.email,
        },
        prefs: {
          ...prev.prefs,
          ...remote.prefs,
          city: remote.city || prev.prefs.city,
          budget: remote.budget ?? prev.prefs.budget,
          currency: remote.currency || prev.prefs.currency,
        },
        collection: remote.collection,
        wishlist: remote.wishlist,
        journal: remote.journal,
        reviews: [
          ...remote.reviews,
          // A local copy of a fragrance this user already reviewed would count twice.
          ...prev.reviews.filter(
            (review) =>
              review.userId === "local" &&
              !remote.reviews.some(
                (remoteReview) =>
                  remoteReview.userId === user.id &&
                  remoteReview.fragranceId === review.fragranceId,
              ),
          ),
        ],
      }));
      setAccount((prev) => ({ ...prev, status: "synced", userId: user.id }));

      const hasLocal =
        local.collection.length +
          local.wishlist.length +
          local.journal.length +
          local.reviews.length >
          0 || Boolean(local.profile.name);
      if (hasLocal && !readMigrationChoice()) {
        pendingRef.current = {
          local: {
            collection: local.collection,
            wishlist: local.wishlist,
            journal: local.journal,
            reviews: local.reviews,
          },
          remote,
        };
        setMigrationPrompt(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [account.email]);

  // Debounced push of profile and preferences while signed in.
  useEffect(() => {
    if (!ready || !account.email || account.status !== "synced") return;
    const supabase = getSupabase();
    if (!supabase) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        const { data } = await supabase.auth.getUser();
        if (!data.user) return;
        await saveProfile(supabase, data.user.id, {
          name: state.profile.name,
          city: state.prefs.city,
          budget: state.prefs.budget,
          currency: state.prefs.currency,
        });
        await savePreferences(supabase, data.user.id, state.prefs);
      })();
    }, 800);
    return () => window.clearTimeout(timer);
  }, [ready, account.email, account.status, state.profile.name, state.prefs]);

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

  const signedIn = useCallback(() => {
    return Boolean(accountRef.current.email) && getSupabase() !== null;
  }, []);

  const addOwnership = useCallback<Store["addOwnership"]>((item) => {
    const entry: Ownership = {
      ...item,
      id: `own_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, collection: [entry, ...prev.collection] }));
    if (!signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const id = await insertCollection(supabase, data.user.id, entry);
      if (!id) return;
      setState((prev) => ({
        ...prev,
        collection: prev.collection.map((row) => (row.id === entry.id ? { ...row, id } : row)),
      }));
    });
  }, [signedIn]);

  const updateOwnership = useCallback<Store["updateOwnership"]>((id, patch) => {
    setState((prev) => ({
      ...prev,
      collection: prev.collection.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
    if (!isUuid(id) || !signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void updateCollection(supabase, id, patch);
  }, [signedIn]);

  const removeOwnership = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      collection: prev.collection.filter((item) => item.id !== id),
    }));
    if (!isUuid(id) || !signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void deleteCollection(supabase, id);
  }, [signedIn]);

  const addWishlist = useCallback<Store["addWishlist"]>((item) => {
    const entry: WishlistItem = {
      ...item,
      id: `wish_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, wishlist: [entry, ...prev.wishlist] }));
    if (!signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const id = await insertWishlist(supabase, data.user.id, entry);
      if (!id) return;
      setState((prev) => ({
        ...prev,
        wishlist: prev.wishlist.map((row) => (row.id === entry.id ? { ...row, id } : row)),
      }));
    });
  }, [signedIn]);

  const updateWishlist = useCallback<Store["updateWishlist"]>((id, patch) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
    if (!isUuid(id) || !signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void updateWishlistRow(supabase, id, patch);
  }, [signedIn]);

  const removeWishlist = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.filter((item) => item.id !== id),
    }));
    if (!isUuid(id) || !signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void deleteWishlist(supabase, id);
  }, [signedIn]);

  const addJournal = useCallback<Store["addJournal"]>((entry) => {
    const record: JournalEntry = {
      ...entry,
      id: `journal_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, journal: [record, ...prev.journal] }));
    if (!signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const id = await insertJournal(supabase, data.user.id, record);
      if (!id) return;
      setState((prev) => ({
        ...prev,
        journal: prev.journal.map((row) => (row.id === record.id ? { ...row, id } : row)),
      }));
    });
  }, [signedIn]);

  const removeJournal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journal: prev.journal.filter((entry) => entry.id !== id),
    }));
    if (!isUuid(id) || !signedIn()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void deleteJournal(supabase, id);
  }, [signedIn]);

  const upsertReview = useCallback<Store["upsertReview"]>((input) => {
    const me = accountRef.current.userId ?? "local";
    const signed = Boolean(accountRef.current.userId) && getSupabase() !== null;
    const now = new Date().toISOString();
    const previous = stateRef.current.reviews.find(
      (review) => review.fragranceId === input.fragranceId && review.userId === me,
    );
    const record: Review = {
      ...input,
      id: previous?.id ?? `review_${Math.random().toString(36).slice(2, 9)}`,
      userId: me,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      reviews: [
        record,
        ...prev.reviews.filter(
          (review) =>
            !(review.fragranceId === input.fragranceId && review.userId === me),
        ),
      ],
    }));

    if (!signed) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const saved = await saveReview(supabase, data.user.id, record);
      if (saved) {
        setState((prev) => ({
          ...prev,
          reviews: [
            saved,
            ...prev.reviews.filter(
              (review) =>
                !(
                  review.fragranceId === saved.fragranceId &&
                  review.userId === saved.userId
                ),
            ),
          ],
        }));
      }
      await saveFragranceRating(supabase, data.user.id, input.fragranceId, input.rating);
    });
  }, []);

  const removeReview = useCallback((id: string) => {
    const review = stateRef.current.reviews.find((entry) => entry.id === id);
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((entry) => entry.id !== id),
    }));
    if (!review || !isUuid(id) || !accountRef.current.userId) return;
    const supabase = getSupabase();
    if (!supabase) return;
    void deleteReview(supabase, id);
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        void deleteFragranceRating(supabase, data.user.id, review.fragranceId);
      }
    });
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

  const resolveMigration = useCallback((choice: MigrationChoice) => {
    setMigrationPrompt(false);
    try {
      window.localStorage.setItem(MIGRATION_KEY, choice);
    } catch {
      /* The dialog still closes; the choice applies to this session. */
    }
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (choice === "never" || !pending) return;
    const supabase = getSupabase();
    if (!supabase) return;

    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      await moveLocalData(supabase, data.user.id, pending.local, {
        collection: pending.remote.collection,
        wishlist: pending.remote.wishlist,
      });
      const remote = await loadRemote(supabase, data.user.id);
      setState((prev) => ({
        ...prev,
        collection: remote.collection,
        wishlist: remote.wishlist,
        journal: remote.journal,
        reviews: remote.reviews,
      }));
    })();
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
      account,
      migrationPrompt,
      resolveMigration,
      upsertReview,
      removeReview,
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
      account,
      migrationPrompt,
      resolveMigration,
      upsertReview,
      removeReview,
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

  return (
    <StoreContext.Provider value={value}>
      {children}
      {migrationPrompt ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="migrate-title"
        >
          <div className="panel w-full max-w-[430px] p-5">
            <p className="label">Signed in</p>
            <h2
              id="migrate-title"
              className="mt-1 text-[17px] font-semibold tracking-[-0.01em]"
            >
              Move your local data to your account?
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">
              Your bottles, wishlist and journal are still on this device. They can move to your
              account now. Nothing is deleted, and no account row is overwritten.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => resolveMigration("once")}
              >
                Move once
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => resolveMigration("always")}
              >
                Always move
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => resolveMigration("never")}
              >
                Never
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </StoreContext.Provider>
  );
}

export function useScentory(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useScentory must be used inside ScentoryProvider");
  return store;
}
