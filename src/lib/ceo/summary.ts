import { format, isValid, parseISO } from "date-fns";

/** The saved summary of one day of an agent's activity. */
export type DaySummary = {
  /** The day it covers, as yyyy-mm-dd in the Boss's own time. */
  day: string;
  text: string;
  /** The last activity line it covers; a newer line means it can be updated. */
  upTo: string;
  at: string;
};

type Line = { id: string; text: string; at: string };

/** The activity lines that happened on `day` (yyyy-mm-dd), in the Boss's own time. */
export function linesOn<T extends Line>(log: readonly T[], day: string): T[] {
  return log.filter((l) => {
    const d = parseISO(l.at);
    return isValid(d) && format(d, "yyyy-MM-dd") === day;
  });
}

/** True when `day` has activity that the saved summary does not cover yet. */
export function needsSummary(
  saved: DaySummary | undefined,
  day: string,
  lines: readonly Line[],
): boolean {
  const last = lines.at(-1);
  if (!last) return false;
  return !(saved?.day === day && saved.upTo === last.id);
}
