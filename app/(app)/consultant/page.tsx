"use client";

import Link from "next/link";
import { ArrowUp, MoveRight, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddOwnershipDialog } from "@/components/AddOwnershipDialog";
import { RecommendationCard } from "@/components/RecommendationCard";
import { getFragrance } from "@/lib/catalogue";
import type { ConsultAnswer } from "@/lib/consult";
import { explain, parseRequirements, recommend } from "@/lib/engine";
import { clarifyChips, composeIntro, constraintSummary, followUpChips } from "@/lib/narration";
import { useScentory } from "@/lib/store";
import type {
  Conversation,
  Fragrance,
  Message,
  Recommendation,
  Requirements,
} from "@/lib/types";
import { cn, uid } from "@/lib/ui";

const STARTERS = [
  "A powerful, dry, smoky fragrance for winter. Nothing sweet.",
  "Something close to Aventus but less obvious.",
  "Office-safe for a hot, humid city.",
  "Tobacco and incense, no vanilla.",
  "A wedding scent under 400 SAR.",
  "Fresh, green and quiet — not a citrus cologne.",
];

function emptyRequirements(): Requirements {
  return {
    intent: "recommendation",
    raw: "",
    notes: [],
    accords: [],
    families: [],
    brands: [],
    excludeNotes: [],
    excludeAccords: [],
    excludeFamilies: [],
    excludeBrands: [],
    seasons: [],
    occasions: [],
    budget: null,
    currency: null,
    gender: null,
    concentration: null,
    houseTypes: [],
    similarTo: null,
    avoidSweet: false,
    unmatched: [],
  };
}

export default function ConsultantPage() {
  const store = useScentory();
  const { prefs, collection, wishlist, ownedIds, conversations } = store;
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState(() => uid("conv"));
  const [mode, setMode] = useState<"local" | "gemini">("local");
  const [thinking, setThinking] = useState(false);
  const [pickerFragrance, setPickerFragrance] = useState<Fragrance | null>(null);
  const [lastRequirements, setLastRequirements] = useState<Requirements | null>(null);
  const [clarify, setClarify] = useState<string[] | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const autoSent = useRef(false);

  const persist = useCallback(
    (nextMessages: Message[], id: string) => {
      if (nextMessages.length === 0) return;
      const title =
        nextMessages.find((message) => message.role === "user")?.content.slice(0, 58) ??
        "Conversation";
      const conversation: Conversation = {
        id,
        title,
        createdAt: new Date().toISOString(),
        messages: nextMessages,
      };
      store.saveConversation(conversation);
    },
    [store],
  );

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMessage: Message = { id: uid("msg"), role: "user", content: trimmed };
      const base = [...messages, userMessage];
      setMessages(base);
      setInput("");
      setThinking(true);

      window.setTimeout(async () => {
        const parsed = parseRequirements(
          lastRequirements ? `${lastRequirements.raw}. ${trimmed}` : trimmed,
        );

        if (
          parsed.notes.length === 0 &&
          parsed.accords.length === 0 &&
          parsed.families.length === 0 &&
          lastRequirements
        ) {
          parsed.notes = lastRequirements.notes;
          parsed.accords = lastRequirements.accords;
          parsed.families = lastRequirements.families;
          parsed.avoidSweet = parsed.avoidSweet || lastRequirements.avoidSweet;
        }
        setLastRequirements(parsed);

        // Include the names that were picked, so "more like the first one"
        // can point at them. The API keeps only the last 800 characters.
        const history = messages.slice(-6).map((message) => {
          const names = (message.cards ?? [])
            .map((card) => getFragrance(card.fragranceId))
            .filter((item): item is Fragrance => Boolean(item))
            .map((item) => `${item.brand} ${item.name}`)
            .slice(0, 4)
            .join("; ");
          const content = names
            ? `${message.content} Picks: ${names}`.slice(0, 800)
            : message.content;
          return { role: message.role, content };
        });

        let answer: ConsultAnswer | null = null;
        let limited = false;
        try {
          const response = await fetch("/api/consult", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: trimmed, history, prefs, ownedIds }),
          });
          if (response.status === 429) limited = true;
          else if (response.ok) answer = (await response.json()) as ConsultAnswer;
        } catch {
          /* The local answer below stands. */
        }

        if (!answer) {
          const result = recommend(parsed, {
            prefs,
            personalisation: prefs.personalisation,
            ownedIds,
            limit: 4,
          });
          const cards: Recommendation[] = result.items.map((item) => {
            const { reasons, drawbacks } = explain(item, parsed);
            return {
              fragranceId: item.fragrance.id,
              score: item.score,
              matched: item.matched,
              reasons,
              drawbacks,
            };
          });
          const needsClarification = result.needsClarification === true;
          answer = {
            mode: "local",
            intro: needsClarification
              ? (result.followUp as string)
              : composeIntro(parsed, cards, result.notices),
            cards: needsClarification ? [] : cards,
            followUp: needsClarification ? result.followUp : null,
            chips: needsClarification ? clarifyChips() : [],
            needsClarification,
          };
        }

        if (limited) {
          answer = {
            ...answer,
            mode: "local",
            intro: `Too many requests. Try again in a minute. ${answer.intro}`,
          };
        }

        const assistant: Message = {
          id: uid("msg"),
          role: "assistant",
          content: answer.intro,
          cards: answer.cards,
          engine: answer.mode,
        };
        const withAssistant = [...base, assistant];
        setMessages(withAssistant);
        setMode(answer.mode);
        setClarify(answer.needsClarification ? answer.chips : null);
        setThinking(false);
        persist(withAssistant, conversationId);
      }, 320);
    },
    [messages, lastRequirements, prefs, ownedIds, conversationId, persist],
  );

  useEffect(() => {
    if (autoSent.current) return;
    const query = new URLSearchParams(window.location.search).get("q");
    if (query) {
      autoSent.current = true;
      send(query);
    }
  }, [send]);

  function newConversation() {
    setMessages([]);
    setConversationId(uid("conv"));
    setLastRequirements(null);
    setClarify(null);
    setHistoryOpen(false);
  }

  function loadConversation(conversation: Conversation) {
    setMessages(conversation.messages);
    setConversationId(conversation.id);
    setLastRequirements(null);
    setClarify(null);
    setHistoryOpen(false);
  }

  const constraints = lastRequirements ? constraintSummary(lastRequirements) : [];
  const profileChips = [...prefs.families, ...prefs.notes, ...prefs.accords].slice(0, 6);
  const exclusions = [
    ...prefs.dislikedNotes,
    ...prefs.dislikedAccords,
    ...prefs.dislikedFamilies,
    ...prefs.excludedBrands,
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Consultant</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Ask for a fragrance.
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="chip cursor-default"
            title="Gemini ranks a shortlist that code already filtered. Local match means the built-in engine answered."
          >
            <span
              className={cn("h-1.5 w-1.5 rounded-full", mode === "gemini" ? "bg-accent" : "bg-ink-soft/60")}
            />
            {mode === "gemini" ? "Gemini picks" : "Local match"}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setHistoryOpen((open) => !open)}
            aria-expanded={historyOpen}
          >
            History
            {conversations.length > 0 ? (
              <span className="num text-[11px] text-ink-soft">{conversations.length}</span>
            ) : null}
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={newConversation}>
            New chat
          </button>
        </div>
      </header>

      {historyOpen ? (
        <section className="panel p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="label">Saved conversations</p>
            {conversations.length > 0 ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm text-[var(--negative)]"
                onClick={() => {
                  store.clearConversations();
                  setHistoryOpen(false);
                }}
              >
                <Trash2 size={12} strokeWidth={1.7} /> Clear
              </button>
            ) : null}
          </div>
          {conversations.length === 0 ? (
            <p className="text-[12.5px] text-ink-soft">
              No history yet. Conversations are stored on this device only.
            </p>
          ) : (
            <ul className="grid gap-1 sm:grid-cols-2">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => loadConversation(conversation)}
                    className={cn(
                      "w-full truncate rounded-lg px-3 py-2 text-left text-[12.5px] transition-colors hover:bg-surface-2",
                      conversation.id === conversationId ? "bg-surface-2 text-ink" : "text-ink-soft",
                    )}
                  >
                    {conversation.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_288px]">
        <div className="flex min-h-[420px] flex-col">
          {messages.length === 0 ? (
            <div className="panel flex flex-1 flex-col justify-center p-6 pb-28 sm:p-8 sm:pb-28 lg:pb-8">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-ink-soft">
                <Sparkles size={18} strokeWidth={1.7} />
              </span>
              <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em]">
                Describe what you want
              </h2>
              <p className="mt-1.5 max-w-[54ch] text-[13px] leading-relaxed text-ink-soft">
                Scentory turns the request into filters, ranks the catalogue, and explains each
                match. Exclusions you set are never overridden.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => send(starter)}
                    className="group flex items-start justify-between gap-3 rounded-xl bg-surface-2 p-3.5 text-left transition-colors hover:bg-line"
                  >
                    <span className="text-[13px] leading-snug">{starter}</span>
                    <MoveRight
                      size={14}
                      strokeWidth={1.6}
                      className="mt-0.5 shrink-0 text-ink-soft transition-colors group-hover:text-accent"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 pb-28 lg:pb-0">
              {messages.map((message) =>
                message.role === "user" ? (
                  <div key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[14px] leading-relaxed text-paper">
                      {message.content}
                    </p>
                  </div>
                ) : (
                  <div key={message.id} className="rise">
                    <div className="flex gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-[12px] font-semibold text-ink-soft">
                        S
                      </span>
                      <div className="min-w-0">
                        <p className="max-w-[62ch] pt-0.5 text-[14px] leading-relaxed">
                          {message.content}
                        </p>
                        <p className="mt-1 text-[10.5px] text-ink-soft">
                          {message.engine === "gemini" ? "Chosen by Gemini" : "Local match"}
                        </p>
                      </div>
                    </div>

                    {message.cards && message.cards.length > 0 ? (
                      <div className="mt-4 grid gap-3 xl:grid-cols-2">
                        {message.cards.map((card) => {
                          const fragrance = getFragrance(card.fragranceId);
                          if (!fragrance) return null;
                          return (
                            <RecommendationCard
                              key={`${message.id}-${card.fragranceId}`}
                              fragrance={fragrance}
                              recommendation={card}
                              saved={wishlist.some((item) => item.fragranceId === fragrance.id)}
                              owned={ownedIds.includes(fragrance.id)}
                              onSave={(item) => {
                                if (wishlist.some((entry) => entry.fragranceId === item.id)) {
                                  const existing = wishlist.find(
                                    (entry) => entry.fragranceId === item.id,
                                  );
                                  if (existing) store.removeWishlist(existing.id);
                                  return;
                                }
                                store.addWishlist({
                                  fragranceId: item.id,
                                  priority: "Medium",
                                  targetPrice: null,
                                  currency: prefs.currency,
                                  notes: "",
                                });
                              }}
                              onAdd={(item) => setPickerFragrance(item)}
                            />
                          );
                        })}
                      </div>
                    ) : null}

                    {message.cards && message.cards.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {followUpChips(lastRequirements ?? emptyRequirements()).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className="chip"
                            onClick={() => send(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    ) : clarify && message.id === messages[messages.length - 1]?.id ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {clarify.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className="chip"
                            onClick={() => send(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ),
              )}

              {thinking ? (
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-2 text-[12px] font-semibold text-ink-soft">
                    S
                  </span>
                  <span className="thinking flex items-center" aria-label="Composing an answer">
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              ) : null}
            </div>
          )}

          {/* Sticky on a phone, so the input stays above the fixed tab bar. */}
          <form
            className="sticky bottom-[68px] z-20 -mx-1 mt-5 rounded-2xl bg-paper/95 px-1 pb-1 pt-2 backdrop-blur-md lg:static lg:bottom-auto lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:backdrop-blur-none"
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
          >
            <div className="panel flex items-end gap-2 p-2 shadow-[var(--shadow)]">
              <label htmlFor="consultant-input" className="sr-only">
                Ask the consultant
              </label>
              <textarea
                id="consultant-input"
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send(input);
                  }
                }}
                placeholder="Ask about a scent, note or house…"
                className="textarea max-h-[140px] min-h-[44px] resize-none border-0 bg-transparent px-2.5 py-2.5 text-[14px] focus:shadow-none"
              />
              <button
                type="submit"
                className="btn btn-primary h-10 w-10 shrink-0 px-0"
                disabled={!input.trim() || thinking}
                aria-label="Send message"
              >
                <ArrowUp size={16} strokeWidth={1.9} />
              </button>
            </div>
            <p className="mt-2 px-1 text-[10.5px] leading-snug text-ink-soft">
              Answers use the 10ML catalogue only. No ratings or reviews are invented, and
              every price is marked est. price.
            </p>
          </form>
        </div>

        <aside className="space-y-4">
          <section className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="label">Your profile</p>
              <Link href="/profile" className="link text-[11.5px]">
                Edit
              </Link>
            </div>
            {profileChips.length === 0 && exclusions.length === 0 ? (
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-soft">
                No saved preferences yet. Add families, notes or exclusions and every ranking
                changes.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {profileChips.map((chip) => (
                  <span key={chip} className="chip cursor-default">
                    {chip}
                  </span>
                ))}
                {exclusions.map((chip) => (
                  <span
                    key={`x-${chip}`}
                    className="chip cursor-default border-[var(--negative)]/30 text-[var(--negative)] line-through"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}
            <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Bottles owned</dt>
                <dd className="num">{collection.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Owned fragrances hidden</dt>
                <dd className="num">{ownedIds.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Personalisation</dt>
                <dd>{prefs.personalisation ? "On" : "Off"}</dd>
              </div>
            </dl>
            {constraints.length > 0 ? (
              <div className="mt-4 border-t border-line pt-3">
                <p className="label mb-2">This request</p>
                <ul className="space-y-1 text-[12px] text-ink-soft">
                  {constraints.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-line bg-surface-2/50 p-5">
            <p className="label">What the ranking uses</p>
            <dl className="mt-2.5 space-y-1.5 text-[12px]">
              {[
                ["Notes", "25%"],
                ["Accords", "20%"],
                ["Your profile", "20%"],
                ["Family", "15%"],
                ["Season and occasion", "10%"],
              ].map(([label, weight]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="text-ink-soft">{label}</dt>
                  <dd className="num">{weight}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2.5 text-[12px] leading-snug text-ink-soft">
              Review sentiment would add 10%. No review data is connected, so weights are
              renormalised.
            </p>
          </section>
        </aside>
      </div>

      <AddOwnershipDialog
        key={pickerFragrance?.id ?? "none"}
        fragrance={pickerFragrance}
        open={pickerFragrance !== null}
        onClose={() => setPickerFragrance(null)}
      />
    </div>
  );
}
