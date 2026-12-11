"use client";

import Link from "next/link";
import { Download, Info, Sparkles, Trash2, X } from "lucide-react";
import { useState } from "react";
import { SectionHeader } from "@/components/SectionHeader";
import { SignOutButton } from "@/components/SignOutButton";
import {
  ALL_ACCORDS,
  ALL_NOTES,
  BRANDS,
  CATALOGUE_META,
  CONCENTRATIONS,
  FAMILIES,
  getFragrance,
} from "@/lib/catalogue";
import { useScentory } from "@/lib/store";
import type { Preferences } from "@/lib/types";
import { cn } from "@/lib/ui";

type PrefKey =
  | "families"
  | "notes"
  | "accords"
  | "dislikedNotes"
  | "dislikedAccords"
  | "dislikedFamilies"
  | "excludedBrands";

function PrefList({
  label,
  hint,
  options,
  values,
  onToggle,
  tone = "neutral",
}: {
  label: string;
  hint: string;
  options: string[];
  values: string[];
  onToggle: (value: string) => void;
  tone?: "neutral" | "negative";
}) {
  const [choice, setChoice] = useState("");
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px]">{label}</p>
        <span className="num text-[11px] text-ink-soft">{values.length}</span>
      </div>
      <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">{hint}</p>

      {values.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {values.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onToggle(value)}
              className={cn(
                "chip h-[26px] gap-1 text-[11.5px]",
                tone === "negative" && "border-[var(--negative)]/35 text-[var(--negative)]",
              )}
              aria-label={`Remove ${value}`}
            >
              {value}
              <X size={10} strokeWidth={2} />
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2.5 text-[11.5px] italic text-ink-soft/70">None set</p>
      )}

      <select
        className="select mt-3 h-9 text-[12.5px]"
        value={choice}
        aria-label={`Add ${label.toLowerCase()}`}
        onChange={(event) => {
          if (!event.target.value) return;
          onToggle(event.target.value);
          setChoice("");
        }}
      >
        <option value="">Add…</option>
        {options
          .filter((option) => !values.includes(option))
          .map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
      </select>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors",
        checked ? "bg-accent" : "bg-line-strong",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export default function ProfilePage() {
  const store = useScentory();
  const { prefs, profile, collection, wishlist, journal, conversations } = store;
  const [confirmReset, setConfirmReset] = useState(false);

  function exportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      schema: "scentory.local.v1",
      catalogue: {
        name: CATALOGUE_META.name,
        sourceVersion: CATALOGUE_META.sourceVersion,
      },
      profile,
      preferences: prefs,
      collection,
      wishlist,
      journal,
      conversations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "scentory-data.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  const prefSetters: Record<PrefKey, (value: string) => void> = {
    families: (value) => store.togglePref("families", value),
    notes: (value) => store.togglePref("notes", value),
    accords: (value) => store.togglePref("accords", value),
    dislikedNotes: (value) => store.togglePref("dislikedNotes", value),
    dislikedAccords: (value) => store.togglePref("dislikedAccords", value),
    dislikedFamilies: (value) => store.togglePref("dislikedFamilies", value),
    excludedBrands: (value) => store.togglePref("excludedBrands", value),
  };

  const values: Record<PrefKey, string[]> = {
    families: prefs.families,
    notes: prefs.notes,
    accords: prefs.accords,
    dislikedNotes: prefs.dislikedNotes,
    dislikedAccords: prefs.dislikedAccords,
    dislikedFamilies: prefs.dislikedFamilies,
    excludedBrands: prefs.excludedBrands,
  };

  const exclusions = [
    ...prefs.dislikedNotes,
    ...prefs.dislikedAccords,
    ...prefs.dislikedFamilies,
    ...prefs.excludedBrands,
  ];

  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Profile</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            {profile.name || "Preferences"}
          </h1>
          <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
            Everything here is set by you. Personalisation can be turned off at any time.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-2">
          <span className="text-[12px]">Personalisation</span>
          <Toggle
            checked={prefs.personalisation}
            onChange={() => store.setPrefs({ personalisation: !prefs.personalisation })}
            label="Use my profile in recommendations"
          />
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3 text-[12px] text-ink-soft">
        {store.account.email ? (
          <>
            <span>Signed in as {store.account.email}</span>
            <SignOutButton className="btn btn-ghost btn-sm" />
          </>
        ) : (
          <>
            <span>Local mode — your data stays in this browser.</span>
            <Link href="/sign-in" className="link">
              Sign in
            </Link>
            {store.account.configured ? null : (
              <span className="text-ink-soft/70">Accounts need the Supabase values.</span>
            )}
          </>
        )}
      </div>

      <section className="grid items-start gap-4 lg:grid-cols-3">
        <div className="panel p-5 lg:col-span-2">
          <p className="label mb-4">Identity</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label mb-2 block" htmlFor="profile-name">
                Name
              </label>
              <input
                id="profile-name"
                className="input"
                value={profile.name}
                onChange={(event) => store.setProfile({ name: event.target.value })}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="label mb-2 block" htmlFor="profile-email">
                Email
              </label>
              <input
                id="profile-email"
                className="input"
                type="email"
                value={profile.email}
                onChange={(event) => store.setProfile({ email: event.target.value })}
                placeholder="Optional, stays on this device"
              />
            </div>
            <div>
              <label className="label mb-2 block" htmlFor="profile-currency">
                Currency
              </label>
              <select
                id="profile-currency"
                className="select"
                value={prefs.currency}
                onChange={(event) => store.setPrefs({ currency: event.target.value })}
              >
                {["SAR", "AED", "USD", "EUR", "GBP"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label mb-2 block" htmlFor="profile-language">
                Language
              </label>
              <select
                id="profile-language"
                className="select"
                value={profile.language}
                onChange={(event) => store.setProfile({ language: event.target.value })}
              >
                {["English", "العربية"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <p className="mt-1.5 text-[11px] text-ink-soft">
                The interface is English only in this build.
              </p>
            </div>
          </div>
        </div>

        <div className="panel p-5">
          <p className="label">Weather location</p>
          <div className="mt-3">
            <label className="label mb-2 block" htmlFor="profile-city">
              City
            </label>
            <input
              id="profile-city"
              className="input"
              value={prefs.city}
              onChange={(event) => store.setPrefs({ city: event.target.value })}
            />
            <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
              Sent to the weather route only. No precise location is requested, and no location
              permission is used.
            </p>
          </div>
          <div className="mt-4 border-t border-line pt-3">
            <label className="label mb-2 block" htmlFor="profile-budget">
              Usual budget ({prefs.currency})
            </label>
            <input
              id="profile-budget"
              className="input num"
              inputMode="numeric"
              value={prefs.budget ?? ""}
              onChange={(event) =>
                store.setPrefs({
                  budget: event.target.value ? Number(event.target.value) : null,
                })
              }
              placeholder="Optional"
            />
            <p className="mt-2 text-[11px] leading-snug text-ink-soft">
              Used as guidance in prose. The catalogue holds no prices, so it never filters.
            </p>
          </div>
        </div>
      </section>

      <section>
        <SectionHeader title="Liked notes, accords and families">
          These raise a fragrance&apos;s score. They never hide a fragrance on their own.
        </SectionHeader>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <PrefList
            label="Fragrance families"
            hint="Broad style. Weighted at 15% when the request names one."
            options={FAMILIES}
            values={values.families}
            onToggle={prefSetters.families}
          />
          <PrefList
            label="Accords"
            hint="The strongest signal in ranking, at 20%."
            options={ALL_ACCORDS}
            values={values.accords}
            onToggle={prefSetters.accords}
          />
          <PrefList
            label="Notes"
            hint="Specific ingredients you look for, weighted at 25%."
            options={ALL_NOTES}
            values={values.notes}
            onToggle={prefSetters.notes}
          />
        </div>
      </section>

      <section>
        <SectionHeader title="Exclusions">
          These are hard filters. The consultant cannot override them, even when a scent would
          otherwise rank first.
        </SectionHeader>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <PrefList
            label="Disliked notes"
            hint="Any listed note here removes the record."
            options={ALL_NOTES}
            values={values.dislikedNotes}
            onToggle={prefSetters.dislikedNotes}
            tone="negative"
          />
          <PrefList
            label="Disliked accords"
            hint="Removes every record carrying the accord."
            options={ALL_ACCORDS}
            values={values.dislikedAccords}
            onToggle={prefSetters.dislikedAccords}
            tone="negative"
          />
          <PrefList
            label="Disliked families"
            hint="Removes a whole style."
            options={FAMILIES}
            values={values.dislikedFamilies}
            onToggle={prefSetters.dislikedFamilies}
            tone="negative"
          />
          <PrefList
            label="Excluded houses"
            hint="Hides a brand you do not buy."
            options={BRANDS}
            values={values.excludedBrands}
            onToggle={prefSetters.excludedBrands}
            tone="negative"
          />
        </div>
        {exclusions.length > 0 ? (
          <p className="mt-3 text-[11.5px] text-ink-soft">
            {exclusions.length} hard {exclusions.length === 1 ? "exclusion" : "exclusions"}{" "}
            active. Already-owned bottles are hidden from recommendations separately.
          </p>
        ) : null}
      </section>

      <section>
        <SectionHeader title="Liked and disliked">
          Every item below came from your own action on a fragrance page. Scentory does not guess
          preferences you did not state.
        </SectionHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["Liked", prefs.likedIds, "likedIds"],
              ["Not for you", prefs.dislikedIds, "dislikedIds"],
            ] as const
          ).map(([label, ids, key]) => (
            <div key={label} className="panel p-4">
              <div className="flex items-baseline justify-between">
                <p className="text-[13px]">{label}</p>
                <span className="num text-[11px] text-ink-soft">{ids.length}</span>
              </div>
              {ids.length === 0 ? (
                <p className="mt-2 text-[11.5px] text-ink-soft">
                  Nothing yet. Use the heart or thumb on a fragrance page.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {ids.map((id) => {
                    const fragrance = getFragrance(id);
                    if (!fragrance) return null;
                    return (
                      <li key={id} className="flex items-center justify-between gap-2">
                        <Link href={`/fragrance/${id}`} className="link truncate text-[12.5px]">
                          {fragrance.name}{" "}
                          <span className="text-ink-soft">{fragrance.brand}</span>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost h-6 w-6 px-0"
                          onClick={() => store.togglePref(key, id)}
                          aria-label={`Remove ${fragrance.name}`}
                        >
                          <X size={12} strokeWidth={1.8} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader eyebrow="Concentration" title="Preferred strength">
          A preference, not a filter. It shapes the wording of recommendations.
        </SectionHeader>
        <div className="panel p-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="chip"
              data-active={prefs.concentration === null}
              onClick={() => store.setPrefs({ concentration: null })}
            >
              No preference
            </button>
            {CONCENTRATIONS.map((option) => (
              <button
                key={option}
                type="button"
                className="chip"
                data-active={prefs.concentration === option}
                onClick={() =>
                  store.setPrefs({
                    concentration: prefs.concentration === option ? null : option,
                  })
                }
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="method" className="scroll-mt-24">
        <SectionHeader title="How answers are made">
          What runs in code, and what Gemini writes.
        </SectionHeader>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <ol className="space-y-3">
              {[
                "Parse the request into notes, accords, families, seasons, occasions and exclusions.",
                "Apply hard filters first: owned bottles, disliked notes, accords, families and houses.",
                "Score what remains in code: notes 25%, accords 20%, profile 20%, family 15%, season and occasion 10%.",
                "Compose reasons from the matched catalogue fields only.",
                "Optionally ask Gemini to rewrite the introduction, with the retrieved records and no other context.",
              ].map((line, index) => (
                <li key={line} className="flex gap-3 text-[12.5px] leading-relaxed">
                  <span className="num mt-[1px] text-[10px] text-accent">0{index + 1}</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="panel p-5">
            <p className="label">Model configuration</p>
            <dl className="mt-2.5 space-y-2 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Primary</dt>
                <dd>gemini-2.5-pro</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Fast</dt>
                <dd>gemini-2.5-flash</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Override</dt>
                <dd className="num">GEMINI_*_MODEL</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
              Model IDs are read from the environment. The names proposed in the product brief
              (gemini-4-hydrogen, gemini-3.8-flash) are not public models, so real IDs are used.
              Gemini never sees the whole conversation and never chooses records.
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-surface-2/60 p-3 text-[11px] leading-relaxed text-ink-soft">
              <Info size={12} strokeWidth={1.8} className="mt-0.5 shrink-0" />
              No OpenAI integration exists anywhere in this project. There is no client-side API
              key.
            </div>
          </div>
        </div>
      </section>

      <section id="data" className="scroll-mt-24">
        <SectionHeader title="Data">
          Local-first. With an account, your records sync to your Supabase project.
        </SectionHeader>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="panel p-5 lg:col-span-2">
            <p className="label">Catalogue source</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">
              {CATALOGUE_META.name}, version {CATALOGUE_META.sourceVersion}. {CATALOGUE_META.note}
            </p>
            <ul className="mt-3 space-y-1.5 text-[11.5px] leading-relaxed text-ink-soft">
              <li>
                {CATALOGUE_META.count ?? 0} fragrances · notes, accords, families, seasons,
                occasions and house country.
              </li>
              <li>No ratings, review text, prices, stock or images from a licensed source.</li>
              <li>FragDB identifiers and dataset versions are reserved for the ingestion layer.</li>
              <li>Illustrations are drawn from accord colours, not product photography.</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <button type="button" className="btn btn-outline btn-sm" onClick={exportData}>
                <Download size={12} strokeWidth={1.8} /> Export my data
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  store.clearConversations();
                }}
              >
                <Sparkles size={12} strokeWidth={1.8} /> Clear conversations
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--negative)]/25 bg-surface p-5">
            <p className="label text-[var(--negative)]">Delete data</p>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
              Deleting removes your preferences, bottles, wishlist, journal and conversations from
              this browser. It cannot be undone.
            </p>
            {confirmReset ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-sm text-[var(--negative)] outline outline-1 outline-[var(--negative)]/40"
                  onClick={() => {
                    store.resetAll();
                    setConfirmReset(false);
                  }}
                >
                  <Trash2 size={12} strokeWidth={1.8} /> Delete everything
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Keep my data
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-outline btn-sm mt-3"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 size={12} strokeWidth={1.8} /> Delete my data
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
