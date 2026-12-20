"use client";
import { useState, useTransition } from "react";
import { recordRating, submitFeedback } from "./actions";

type Site = { key: string; label: string };

export function ReviewFlow({
  token,
  firstName,
  businessName,
  sites,
  initialRating,
}: {
  token: string;
  firstName: string;
  businessName: string;
  sites: Site[];
  initialRating: number | null;
}) {
  const [rating, setRating] = useState<number | null>(initialRating);
  const [hover, setHover] = useState(0);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPrivate, setShowPrivate] = useState(false);
  const [pending, start] = useTransition();

  const pick = (n: number) => {
    setRating(n);
    setShowPrivate(n <= 3);
    start(async () => {
      await recordRating(token, n);
    });
  };

  const send = () =>
    start(async () => {
      const res = await submitFeedback(token, rating ?? 3, message);
      if (res.ok) setSent(true);
      else setError(res.error ?? "Something went wrong.");
    });

  const siteButtons = (primary: boolean) =>
    sites.length > 0 && (
      <div className="flex flex-col gap-2">
        {sites.map((s) => (
          <a key={s.key} href={`/r/${token}/go/${s.key}`} className={primary ? "btn py-3 text-base" : "btn-secondary"}>
            Post a review on {s.label}
          </a>
        ))}
      </div>
    );

  return (
    <div className="mt-4 space-y-6">
      <h1 className="text-2xl font-bold">
        {firstName ? `${firstName}, how` : "How"} was your experience?
      </h1>
      <div className="flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => pick(n)}
            className={`text-5xl transition-transform hover:scale-110 ${(hover || rating || 0) >= n ? "text-amber-400" : "text-slate-200"}`}
          >
            ★
          </button>
        ))}
      </div>

      {rating !== null && rating >= 4 && (
        <div className="space-y-4">
          <p className="text-slate-600">
            Thank you! It would mean a lot if you shared that publicly. It helps others find {businessName}.
          </p>
          {siteButtons(true)}
          {!showPrivate && (
            <button type="button" className="text-sm text-slate-500 underline" onClick={() => setShowPrivate(true)}>
              Or send a private note to the team
            </button>
          )}
        </div>
      )}

      {rating !== null && showPrivate && !sent && (
        <div className="space-y-3 text-left">
          <p className="text-center text-slate-600">
            {rating <= 3
              ? `We're sorry it wasn't perfect. Tell the ${businessName} team what happened and they'll follow up.`
              : "Your note goes straight to the team."}
          </p>
          <textarea
            className="input"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What could we have done better?"
          />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="button" className="btn w-full" disabled={pending || !message.trim()} onClick={send}>
            {pending ? "Sending…" : "Send privately"}
          </button>
        </div>
      )}
      {sent && <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800">Thank you. The team has your message.</p>}

      {rating !== null && rating <= 3 && sites.length > 0 && (
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">You&apos;re also welcome to leave a public review:</p>
          {siteButtons(false)}
        </div>
      )}
    </div>
  );
}
