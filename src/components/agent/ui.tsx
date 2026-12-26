import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Every icon in the sidebar is a thin line icon. */
export const ic = {
  strokeWidth: 1.75,
  className: "icon-3d size-4 shrink-0",
  "aria-hidden": true,
} as const;

export const FIELD =
  "h-9 w-full min-w-0 rounded-xl border border-offwhite/18 well-3d px-3 text-sm text-offwhite outline-hidden placeholder:text-offwhite/45 focus-visible:border-mint [color-scheme:dark]";

export function Btn({ on, className, ...props }: ComponentProps<"button"> & { on?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "key-3d mb-[3px] inline-flex h-8 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[13px] font-medium disabled:cursor-default disabled:opacity-40",
        on
          ? "border-mint text-mint [--face:var(--navy)]"
          : "border-offwhite/18 text-offwhite hover:border-mint/45",
        className,
      )}
    />
  );
}

/**
 * A bar between two sections that the Boss drags up or down to resize them. Arrow keys move it
 * too, and a double click puts it back.
 */
export function Divider({
  label,
  value,
  min,
  max,
  onDrag,
  onStep,
  onReset,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  /** The pointer's height on screen while dragging. */
  onDrag: (clientY: number) => void;
  /** -1 for up, 1 for down. */
  onStep: (dir: -1 | 1) => void;
  onReset: () => void;
}) {
  const [active, setActive] = useState(false);
  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      title="Drag to resize · double-click to reset"
      tabIndex={0}
      data-separator={active ? "active" : "idle"}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(true);
      }}
      onPointerMove={(e) => {
        if (active) onDrag(e.clientY);
      }}
      onPointerUp={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      onDoubleClick={onReset}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        onStep(e.key === "ArrowUp" ? -1 : 1);
      }}
      className={cn(
        "group relative z-10 grid h-3 shrink-0 cursor-row-resize touch-none place-items-center border-y border-offwhite/12 select-none",
        active ? "bg-navy-lift" : "bg-navy-deep hover:bg-navy-lift/70",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-1 w-10 rounded-full shadow-[0_1px_0_oklch(0_0_0/60%),inset_0_1px_0_oklch(1_0_0/35%)] transition-colors",
          active ? "bg-mint" : "bg-offwhite/35 group-hover:bg-mint",
        )}
      />
    </div>
  );
}

/** A square button that shows only an icon; `label` is what it does. */
export function IconBtn({
  label,
  className,
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cn(
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-offwhite/75 transition-colors hover:bg-mint/10 hover:text-offwhite disabled:cursor-default disabled:opacity-40",
        className,
      )}
    />
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn(
        "relative h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors",
        on ? "border-mint bg-mint" : "border-offwhite/18 well-3d",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-3.5 rounded-full shadow-[0_1px_2px_oklch(0_0_0/60%)] transition-transform",
          on ? "translate-x-4 bg-navy-deep" : "bg-offwhite",
        )}
      />
    </button>
  );
}
