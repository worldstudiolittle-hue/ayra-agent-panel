import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { useEffect } from "react";
import { create } from "zustand";

import { day, dayKey, nowIso } from "@/lib/ceo/fmt";
import { useDesk } from "@/lib/ceo/store";
import { linesOn, needsSummary } from "@/lib/ceo/summary";
import { summariseDay } from "@/lib/ceo/summary.functions";

import type { Agent } from "./tools";
import { Btn, ic } from "./ui";

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const FAILED = "The summary couldn't be written just now. Try again.";

/**
 * Summaries being written and the last problem, by agent. Kept outside the component so a
 * summary still in the making survives a switch of tab and is never asked for twice.
 */
const useJobs = create<{ busy: Record<string, boolean>; problem: Record<string, string> }>()(
  () => ({ busy: {}, problem: {} }),
);
// A day's first summary is written on its own once; after that only the Boss asks for it.
const tried = new Set<string>();

/** The AI-written summary of the day's activity, at the top of the Activity Log. */
export function DailySummary({ agent }: { agent: Agent }) {
  const { desk, edit } = useDesk(agent.id);
  const run = useServerFn(summariseDay);
  const busy = useJobs((s) => s.busy[agent.id] ?? false);
  const problem = useJobs((s) => s.problem[agent.id] ?? "");
  const today = dayKey(new Date());
  const lines = linesOn(desk.log, today);
  const saved = desk.summary;
  const stale = needsSummary(saved, today, lines);
  const last = lines.at(-1)?.id;

  const write = () => {
    if (!last || useJobs.getState().busy[agent.id]) return;
    const set = (on: boolean, text: string) =>
      useJobs.setState((s) => ({
        busy: { ...s.busy, [agent.id]: on },
        problem: { ...s.problem, [agent.id]: text },
      }));
    set(true, "");
    run({
      data: {
        agent: agent.name,
        day: today,
        lines: lines.map((l) => ({ time: clock(l.at), text: l.text })),
      },
    }).then(
      (res) => {
        if (res.ok)
          edit((d) => void (d.summary = { day: today, text: res.text, upTo: last, at: nowIso() }));
        set(false, res.ok ? "" : res.error);
      },
      () => set(false, FAILED),
    );
  };

  const first = stale && saved?.day !== today;
  useEffect(() => {
    const key = `${agent.id}:${today}`;
    if (!first || tried.has(key)) return;
    tried.add(key);
    write();
    // Only the first look at a day without a summary starts one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first, agent.id, today]);

  if (!saved && lines.length === 0) return null;

  return (
    <section
      aria-label="Daily summary"
      aria-busy={busy}
      className="well-3d mb-2.5 rounded-xl border border-offwhite/16 px-3 py-2"
    >
      <div className="flex items-center gap-2">
        <Sparkles {...ic} className="icon-3d size-4 shrink-0 text-mint" />
        <h3 className="min-w-0 flex-1 truncate text-[13px] font-medium">
          Daily summary{saved ? ` · ${day(saved.day)}` : ""}
        </h3>
        {(stale || busy) && (
          <Btn className="mb-0 h-7 rounded-full px-2.5" disabled={busy} onClick={write}>
            {busy ? "Writing…" : saved?.day === today ? "Update" : "Summarise"}
          </Btn>
        )}
      </div>
      {saved ? (
        <>
          <p className="mt-1.5 text-[13px] leading-snug break-words">{saved.text}</p>
          <p className="mt-1 text-xs text-offwhite/60">Written by AI at {clock(saved.at)}</p>
        </>
      ) : (
        !problem && (
          <p className="mt-1.5 text-[13px] leading-snug text-offwhite/60">
            {busy ? "Reading today's activity…" : "No summary yet for today."}
          </p>
        )
      )}
      {problem && !busy && (
        <p role="alert" className="mt-1.5 text-[13px] leading-snug text-offwhite/75">
          {problem}
        </p>
      )}
    </section>
  );
}
