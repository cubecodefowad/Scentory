"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Wordmark } from "@/components/AppShell";
import { FragrancePicker } from "@/components/FragrancePicker";
import { AccordRibbon } from "@/components/AccordRibbon";
import { ALL_ACCORDS, FAMILIES, getFragrance } from "@/lib/catalogue";
import { useScentory } from "@/lib/store";
import { cn } from "@/lib/ui";

const NOTES = [
  "Bergamot",
  "Rose",
  "Vanilla",
  "Oud",
  "Tobacco",
  "Sandalwood",
  "Iris",
  "Incense",
  "Patchouli",
  "Jasmine",
  "Vetiver",
  "Honey",
];

const STEPS = ["You", "Taste", "Own"];

export default function OnboardingPage() {
  const store = useScentory();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(store.profile.name);
  const [city, setCity] = useState(store.prefs.city);
  const [currency, setCurrency] = useState(store.prefs.currency);
  const [language, setLanguage] = useState(store.profile.language);
  const [owned, setOwned] = useState<string[]>([]);

  function finish() {
    store.setProfile({ name: name.trim(), language });
    store.completeOnboarding(
      {
        city: city.trim() || "Riyadh",
        currency,
      },
      name.trim(),
    );
    for (const id of owned) {
      store.addOwnership({
        fragranceId: id,
        bottleSize: null,
        quantity: 1,
        remaining: null,
        purchaseDate: null,
        price: null,
        currency,
        retailer: "",
        batchCode: "",
        status: "In rotation",
        rating: null,
        notes: "",
        shelf: null,
      });
    }
    router.push("/");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-8">
        <Wordmark small />
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            store.completeOnboarding();
            router.push("/");
          }}
        >
          Skip
        </button>
      </header>

      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex items-center gap-2">
          {STEPS.map((label, index) => (
            <div key={label} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  "num flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium",
                  index <= step ? "bg-accent-wash text-accent" : "bg-surface-2 text-ink-soft",
                )}
              >
                {index < step ? <Check size={12} strokeWidth={2.4} /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-[12px]",
                  index === step ? "font-medium text-ink" : "text-ink-soft",
                )}
              >
                {label}
              </span>
              {index < STEPS.length - 1 ? (
                <span className="h-px flex-1 bg-line" />
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-8 flex-1">
          {step === 0 ? (
            <div className="rise">
              <h1 className="text-[26px] font-semibold tracking-[-0.025em] sm:text-[30px]">
                Your name
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
                Stays on this device. There is no account in this build.
              </p>
              <div className="mt-7 space-y-4">
                <div>
                  <label className="label mb-2 block" htmlFor="ob-name">
                    Name
                  </label>
                  <input
                    id="ob-name"
                    className="input h-11"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="How should the app greet you?"
                    autoFocus
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label mb-2 block" htmlFor="ob-city">
                      City
                    </label>
                    <input
                      id="ob-city"
                      className="input h-11"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="Riyadh"
                    />
                    <p className="mt-1.5 text-[12px] text-ink-soft">Used for weather only.</p>
                  </div>
                  <div>
                    <label className="label mb-2 block" htmlFor="ob-currency">
                      Currency
                    </label>
                    <select
                      id="ob-currency"
                      className="select h-11"
                      value={currency}
                      onChange={(event) => setCurrency(event.target.value)}
                    >
                      {["SAR", "AED", "USD", "EUR", "GBP"].map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label mb-2 block" htmlFor="ob-language">
                    Language
                  </label>
                  <select
                    id="ob-language"
                    className="select h-11"
                    value={language}
                    onChange={(event) => setLanguage(event.target.value)}
                  >
                    {["English", "العربية"].map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[12px] text-ink-soft">
                    Only the English interface is implemented.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="rise">
              <h1 className="text-[26px] font-semibold tracking-[-0.025em] sm:text-[30px]">
                Your preferences
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
                Pick as much or as little as you like. You can change this later.
              </p>

              <div className="mt-6">
                <p className="label mb-2">Families</p>
                <div className="flex flex-wrap gap-1.5">
                  {FAMILIES.map((family) => (
                    <button
                      key={family}
                      type="button"
                      className="chip"
                      data-active={store.prefs.families.includes(family)}
                      onClick={() => store.togglePref("families", family)}
                    >
                      {family}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <p className="label mb-2">Accords</p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_ACCORDS.slice(0, 22).map((accord) => (
                    <button
                      key={accord}
                      type="button"
                      className="chip"
                      data-active={store.prefs.accords.includes(accord)}
                      onClick={() => store.togglePref("accords", accord)}
                    >
                      {accord}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <p className="label mb-2">Notes</p>
                <div className="flex flex-wrap gap-1.5">
                  {NOTES.map((note) => (
                    <button
                      key={note}
                      type="button"
                      className="chip"
                      data-active={store.prefs.notes.includes(note)}
                      onClick={() => store.togglePref("notes", note)}
                    >
                      {note}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label mb-2 block" htmlFor="ob-budget">
                    Usual budget ({currency})
                  </label>
                  <input
                    id="ob-budget"
                    className="input num"
                    inputMode="numeric"
                    value={store.prefs.budget ?? ""}
                    onChange={(event) =>
                      store.setPrefs({
                        budget: event.target.value ? Number(event.target.value) : null,
                      })
                    }
                    placeholder="Optional"
                  />
                </div>
                <label className="flex h-10 items-center gap-2.5 text-[13px] text-ink">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--accent)]"
                    checked={store.prefs.dislikedAccords.includes("Sweet")}
                    onChange={() => store.togglePref("dislikedAccords", "Sweet")}
                  />
                  Avoid sweet fragrances
                </label>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="rise">
              <h1 className="text-[26px] font-semibold tracking-[-0.025em] sm:text-[30px]">
                Bottles you own
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
                Add what you own so recommendations stop suggesting it. Price and size can wait.
              </p>

              <div className="mt-6">
                <FragrancePicker
                  id="ob-owned"
                  value={null}
                  excludeIds={owned}
                  onChange={(id) => {
                    if (!id) return;
                    setOwned((current) =>
                      current.includes(id) ? current : [...current, id],
                    );
                  }}
                  label="Add a bottle"
                  placeholder="Search the catalogue"
                />
              </div>

              {owned.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {owned.map((id) => {
                    const fragrance = getFragrance(id);
                    if (!fragrance) return null;
                    return (
                      <li
                        key={id}
                        className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px]">{fragrance.name}</p>
                          <p className="text-[12px] text-ink-soft">{fragrance.brand}</p>
                        </div>
                        <AccordRibbon accords={fragrance.accords} count={3} className="w-[44px]" />
                        <button
                          type="button"
                          className="btn btn-ghost h-7 w-7 px-0"
                          onClick={() =>
                            setOwned((current) => current.filter((entry) => entry !== id))
                          }
                          aria-label={`Remove ${fragrance.name}`}
                        >
                          <X size={14} strokeWidth={1.9} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-line p-4">
                  <p className="flex items-center gap-2 text-[13px] text-ink-soft">
                    <Plus size={14} strokeWidth={1.8} />
                    Nothing added. You can do this later in Collection.
                  </p>
                </div>
              )}

              <p className="mt-5 text-[12px] leading-relaxed text-ink-soft">
                The catalogue comes from the 10ML Fragrance Index and grows with each import.
                A licensed dataset can replace it later without changing your records.
              </p>
            </div>
          ) : null}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          {step > 0 ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep((current) => current - 1)}
            >
              <ArrowLeft size={15} strokeWidth={1.8} /> Back
            </button>
          ) : (
            <Link href="/" className="btn btn-ghost">
              Explore first
            </Link>
          )}
          <div className="flex items-center gap-3">
            <span className="num text-[12px] text-ink-soft">
              {step + 1} / {STEPS.length}
            </span>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep((current) => current + 1)}
              >
                Continue
                <ArrowRight size={15} strokeWidth={1.8} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={finish}>
                Finish
                <ArrowRight size={15} strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
