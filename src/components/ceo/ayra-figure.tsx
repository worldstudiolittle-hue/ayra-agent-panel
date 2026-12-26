import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import depthArt from "@/assets/ayra-depth.png.asset.json";
import calmArt from "@/assets/ayra-calm-hd.webp.asset.json";
import eyesClosed from "@/assets/ayra-eyes-closed-hd.webp.asset.json";
import facesArt from "@/assets/ayra-faces.webp.asset.json";
import happyArt from "@/assets/ayra-happy-hd.webp.asset.json";
import listening from "@/assets/ayra-listening-hd.webp.asset.json";
import lookDown from "@/assets/ayra-look-down-hd.webp.asset.json";
import lookLeft from "@/assets/ayra-look-left-hd.webp.asset.json";
import lookRight from "@/assets/ayra-look-right-hd.webp.asset.json";
import mouthAh from "@/assets/ayra-mouth-ah-hd.webp.asset.json";
import mouthEe from "@/assets/ayra-mouth-ee-hd.webp.asset.json";
import mouthOh from "@/assets/ayra-mouth-oh-hd.webp.asset.json";
import portrait from "@/assets/ayra-portrait-hd.webp.asset.json";
import smileArt from "@/assets/ayra-smile-hd.webp.asset.json";
import thinkingArt from "@/assets/ayra-thinking-hd.webp.asset.json";
import { useCeo } from "@/lib/ceo/store";
import { useAyra } from "@/lib/ceo/voice";
import { cn } from "@/lib/utils";

import { createAyra3D, FACES, type Ayra3D, type FaceName } from "./ayra-3d";

// Where each expression sits on the portrait, as a share of its width and height.
const EYES = { left: "30.816%", top: "33.691%", width: "38.628%", height: "7.812%" };
const SMILE = { left: "34.722%", top: "43.75%", width: "29.861%", height: "10.156%" };
// Her thinking look (eyes up and away) and her happy face, cut from the same portrait.
const THINK = { left: "28.819%", top: "31.25%", width: "42.361%", height: "10.938%" };
const HAPPY = { left: "28.819%", top: "31.738%", width: "42.361%", height: "23.438%" };
// Her eyes turned left, right and down, and softly half closed: the same box as the thinking look.
const GAZE = THINK;
const MOUTH_EE = { left: "36.458%", top: "45.166%", width: "26.91%", height: "13.672%" };
type Gaze = "ahead" | "left" | "right" | "down";
const MOUTH = { left: "38.194%", top: "45.166%", width: "23.438%", height: "10.01%" };

// How quickly each expression arrives in her 3D form (per second); 0 means at once.
const PACE: Record<FaceName, number> = {
  smile: 3,
  happy: 3,
  thinking: 9,
  left: 30,
  right: 30,
  down: 30,
  calm: 3,
  oh: 45,
  ah: 45,
  ee: 45,
  closed: 0,
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
// How long she waits between blinks, by what she is doing: people blink less while thinking.
const BLINK_GAP = {
  idle: [2200, 5800],
  listening: [2400, 5000],
  thinking: [3600, 7200],
  speaking: [1700, 3800],
} as const;

export function AyraFigure({ className }: { className?: string }) {
  const mode = useAyra((s) => s.mode);
  const mouth = useAyra((s) => s.mouth);
  const open = useAyra((s) => s.open);
  const motion = useCeo((s) => s.prefs.motion);
  const where = useRouterState({ select: (s) => s.location.searchStr });
  // Her eyelids: 0 open, 1 half way, 2 shut. A blink passes through half way both ways.
  const [lid, setLid] = useState<0 | 1 | 2>(0);
  // Where her eyes point. They move first and quickly; her head follows more slowly.
  const [gaze, setGaze] = useState<Gaze>("ahead");
  // Now and then her eyes soften and rest half closed for a moment.
  const [calm, setCalm] = useState(false);
  // Her resting smile comes and goes a little, so it never looks painted on.
  const [warmth, setWarmth] = useState(1);
  // A fuller, happy smile: when she greets the Boss, after she has answered, and now and then.
  const [happy, setHappy] = useState(false);
  const happyOff = useRef(0);
  const beHappy = useRef<(ms: number) => void>(() => undefined);
  const was = useRef(mode);
  const pose = useRef<HTMLDivElement>(null);
  // Her 3D form is drawn here once it is ready; until then, and where a browser can't, the flat
  // picture below shows instead.
  const stage = useRef<HTMLCanvasElement>(null);
  const [solid, setSolid] = useState(false);
  const face = useRef<{ want: Record<FaceName, number>; half: boolean; listening: number }>({
    want: { smile: 0, happy: 0, thinking: 0, left: 0, right: 0, down: 0, calm: 0, oh: 0, ah: 0, ee: 0, closed: 0 },
    half: false,
    listening: 0,
  });
  const glanceUntil = useRef(0);
  const blinkNow = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    const close = (then: () => void) => {
      const steps: [0 | 1 | 2, number][] = [
        [1, 45],
        [2, rnd(70, 110)],
        [1, 60],
        [0, 0],
      ];
      const run = (i: number) => {
        const step = steps[i];
        if (!step) return;
        setLid(step[0]);
        if (step[0] === 0) then();
        else t = window.setTimeout(() => run(i + 1), step[1]);
      };
      run(0);
    };
    const next = (delay: number) => {
      t = window.setTimeout(
        () =>
          close(() => {
            const [lo, hi] = BLINK_GAP[useAyra.getState().mode];
            // Now and then a second blink follows straight after the first.
            next(Math.random() < 0.18 ? 180 : rnd(lo, hi));
          }),
        delay,
      );
    };
    blinkNow.current = () => {
      window.clearTimeout(t);
      close(() => next(rnd(1800, 4200)));
    };
    next(1500);
    return () => {
      window.clearTimeout(t);
      blinkNow.current = () => undefined;
      setLid(0);
    };
  }, [motion]);

  useEffect(() => {
    if (!motion) return;
    let t = 0;
    let calmOff = 0;
    beHappy.current = (ms) => {
      window.clearTimeout(happyOff.current);
      setHappy(true);
      happyOff.current = window.setTimeout(() => setHappy(false), ms);
    };
    const shift = () => {
      setWarmth(Math.random() < 0.7 ? 1 : rnd(0.45, 0.7));
      if (useAyra.getState().mode === "idle" && Math.random() < 0.3)
        beHappy.current(rnd(1800, 3200));
      else if (useAyra.getState().mode === "idle" && Math.random() < 0.25) {
        setCalm(true);
        window.clearTimeout(calmOff);
        calmOff = window.setTimeout(() => setCalm(false), rnd(2200, 3800));
      }
      t = window.setTimeout(shift, rnd(5000, 12000));
    };
    t = window.setTimeout(shift, rnd(5000, 12000));
    const greet = window.setTimeout(() => beHappy.current(2600), 700);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(greet);
      window.clearTimeout(calmOff);
      setCalm(false);
      window.clearTimeout(happyOff.current);
      beHappy.current = () => undefined;
      setHappy(false);
    };
  }, [motion]);

  // She blinks as she changes what she is doing, the way people do when they start to speak.
  useEffect(() => {
    if (mode !== "idle") blinkNow.current();
    // Having said her piece, she smiles at the Boss.
    if (mode === "idle" && was.current === "speaking") beHappy.current(2400);
    was.current = mode;
  }, [mode]);

  // A page opening in the workspace draws her attention there for a moment.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else glanceUntil.current = performance.now() + 1500;
  }, [where]);

  /**
   * Her movement. Every frame eases towards a target built from what she is doing, where the
   * Boss's pointer is, slow drifting sway and short impulses (nods, speech beats). Because it only
   * ever eases, a new instruction takes over mid-movement without a jump, and no loop repeats.
   */
  useEffect(() => {
    const el = pose.current;
    if (!el) return;
    if (!motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.removeProperty("transform");
      return;
    }
    const phase = Array.from({ length: 6 }, () => rnd(0, Math.PI * 2));
    const wave = (t: number, speed: number, i: number) => Math.sin(t * speed + (phase[i] ?? 0));
    const cur = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, scale: 1.03 };
    let posture = { yaw: 0, roll: 0, x: 0 };
    let nextPosture = 0;
    let nextNod = 0;
    let nod = 0;
    let kick = 0;
    let side = 1;
    let lastBeat = useAyra.getState().beat;
    let pointer = { x: 0, y: 0, at: -1e9 };
    let last = performance.now();
    let frame = 0;
    let eyes: Gaze = "ahead";
    let body: Ayra3D | null = null;
    let over = false;
    const shown = FACES.map(() => 0);
    let glow = 0;
    if (stage.current)
      void createAyra3D(
        stage.current,
        { portrait: portrait.url, listening: listening.url, faces: facesArt.url, depth: depthArt.url },
        () => {
          body = null;
          setSolid(false);
        },
      ).then((made) => {
        if (over) made?.dispose();
        else if (made) {
          body = made;
          setSolid(true);
        }
      });
    // With nothing to follow, her eyes wander off for a moment now and then, as people's do.
    let wander = { x: 0, y: 0, until: 0 };
    let nextWander = performance.now() + rnd(5000, 9000);

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer = {
        x: clamp(((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 2),
        y: clamp(((e.clientY - (r.top + r.height * 0.38)) / window.innerHeight) * 2),
        at: performance.now(),
      };
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const { mode: doing, beat } = useAyra.getState();

      // Posture: every few seconds she settles a little differently.
      if (now > nextPosture) {
        posture = { yaw: rnd(-1, 1), roll: rnd(-0.5, 0.5), x: rnd(-0.35, 0.35) };
        nextPosture = now + rnd(6000, 14000);
      }
      // Each word she says gives her head a small beat, on alternating sides.
      if (beat !== lastBeat) {
        lastBeat = beat;
        kick = 1;
        side = -side;
      }
      // While listening she nods now and then.
      if (doing === "listening" && now > nextNod) {
        nod = 1;
        nextNod = now + rnd(2400, 4800);
      }
      kick *= Math.exp(-dt * 7);
      nod *= Math.exp(-dt * 4.5);

      // Where she looks: away while thinking, at a page that just opened, at the Boss's pointer
      // while it moves, and otherwise straight ahead at the Boss.
      let look = { x: 0, y: 0 };
      if (doing === "thinking") look = { x: -0.8, y: -0.5 };
      else if (now < glanceUntil.current) {
        const r = el.getBoundingClientRect();
        look = { x: r.left + r.width / 2 > window.innerWidth / 2 ? -0.9 : 0.9, y: 0.15 };
      } else if (now - pointer.at < 4000) look = pointer;
      else if (doing === "idle") {
        if (now > nextWander) {
          const pick = Math.random();
          wander = {
            x: pick < 0.4 ? -0.6 : pick < 0.8 ? 0.6 : 0,
            y: pick < 0.8 ? rnd(-0.1, 0.2) : 0.7,
            until: now + rnd(700, 1500),
          };
          nextWander = now + rnd(6000, 13000);
        }
        if (now < wander.until) look = wander;
      }

      // Her eyes jump to what she looks at; a little slack stops them flickering at the edges.
      const far = eyes === "ahead" ? 0.26 : 0.15;
      const want: Gaze =
        doing === "thinking"
          ? "ahead"
          : look.x < -far
            ? "left"
            : look.x > far
              ? "right"
              : look.y > (eyes === "down" ? 0.3 : 0.42)
                ? "down"
                : "ahead";
      if (want !== eyes) {
        eyes = want;
        setGaze(want);
      }

      const drift = doing === "thinking" ? 1.6 : 1;
      const target = {
        yaw: posture.yaw + (wave(t, 0.31, 0) * 0.6 + wave(t, 0.73, 1) * 0.3) * drift + look.x * 6.5,
        pitch:
          wave(t, 0.27, 2) * 0.4 +
          wave(t, 0.61, 3) * 0.2 -
          look.y * 3.2 -
          nod * 2.2 -
          kick * 1 -
          (doing === "listening" ? 1 : 0),
        roll:
          posture.roll +
          wave(t, 0.19, 4) * 0.35 +
          kick * 0.5 * side +
          look.x * 1.3 +
          (doing === "listening" ? 1.1 : doing === "thinking" ? -1.4 : 0),
        // She leans a little towards what she looks at, and bows in as she listens.
        x: posture.x + look.x * 1.6,
        y: wave(t, 0.23, 5) * 0.12 + look.y * 0.6 + (doing === "listening" ? 0.35 : 0),
        scale:
          1.03 +
          // She leans in a touch towards something below her.
          Math.max(0, look.y) * 0.008 +
          (doing === "listening" ? 0.014 : doing === "speaking" ? 0.006 : 0),
      };
      const ease = 1 - Math.exp(-dt * (doing === "thinking" ? 2.2 : 3.2));
      for (const k of ["yaw", "pitch", "roll", "x", "y", "scale"] as const) {
        cur[k] += (target[k] - cur[k]) * ease;
      }
      if (body) {
        const f = face.current;
        FACES.forEach((layer, i) => {
          const pace = PACE[layer.name];
          const want = f.want[layer.name];
          const was = shown[i] ?? 0;
          shown[i] = pace ? was + (want - was) * (1 - Math.exp(-dt * pace)) : want;
        });
        glow += (f.listening - glow) * (1 - Math.exp(-dt * 4));
        const calmAt = FACES.findIndex((l) => l.name === "calm");
        const out = f.half ? shown.map((v, i) => (i === calmAt ? 1 : v)) : shown;
        // In 3D her head really turns, so it can turn further than the flat picture could tilt.
        body.draw(
          { ...cur, yaw: cur.yaw * 1.7, pitch: cur.pitch * 1.6, roll: cur.roll * 1.1 },
          out,
          glow,
          t,
        );
      } else
        el.style.transform = `perspective(1400px) translate3d(${cur.x.toFixed(3)}%, ${cur.y.toFixed(3)}%, 0) rotateY(${cur.yaw.toFixed(3)}deg) rotateX(${cur.pitch.toFixed(3)}deg) rotate(${cur.roll.toFixed(3)}deg) scale(${cur.scale.toFixed(4)})`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      over = true;
      body?.dispose();
      body = null;
      setSolid(false);
    };
  }, [motion]);

  // A gentle smile at rest and while she listens; it eases while she talks and goes when she thinks.
  const smile =
    mode === "thinking" ? 0 : mode === "speaking" ? 0.5 : mode === "listening" ? 1 : warmth;
  const glad = happy && mode === "idle" ? 1 : 0;

  const lips = (id: "oh" | "ah" | "ee") => (mouth === id ? Math.min(1, open * 2.2) : 0);
  const looking = (id: Gaze) => (gaze === id && mode !== "thinking" ? 1 : 0);
  face.current = {
    want: {
      smile: smile * (1 - open * 0.7),
      happy: glad,
      thinking: mode === "thinking" ? 1 : 0,
      left: looking("left"),
      right: looking("right"),
      down: looking("down"),
      calm: calm && gaze === "ahead" && mode === "idle" ? 1 : 0,
      oh: lips("oh"),
      ah: lips("ah"),
      ee: lips("ee"),
      closed: lid === 2 ? 1 : 0,
    },
    half: lid === 1,
    listening: mode === "listening" ? 1 : 0,
  };

  return (
    <div className={cn("ayra-frame", className)}>
      <div className="ayra-figure">
        <div ref={pose} className={cn("ayra-pose", solid && "opacity-0")}>
          <div className="ayra-breath">
            <img
              src={portrait.url}
              alt="AYRA, the AI CEO"
              fetchPriority="high"
              className="inset-0 size-full"
              draggable={false}
            />
            <img
              src={listening.url}
              alt=""
              className={cn(
                "inset-0 size-full transition-opacity duration-500",
                mode === "listening" ? "opacity-100" : "opacity-0",
              )}
            />
            <img
              src={smileArt.url}
              alt=""
              style={{ ...SMILE, opacity: smile * (1 - open * 0.7) }}
              className="transition-opacity duration-700 ease-out"
            />
            <img
              src={happyArt.url}
              alt=""
              style={{ ...HAPPY, opacity: glad }}
              className="transition-opacity duration-700 ease-in-out"
            />
            <img
              src={thinkingArt.url}
              alt=""
              style={THINK}
              className={cn(
                "transition-opacity duration-300 ease-out",
                mode === "thinking" ? "opacity-100" : "opacity-0",
              )}
            />
            {(
              [
                ["left", lookLeft.url],
                ["right", lookRight.url],
                ["down", lookDown.url],
              ] as const
            ).map(([id, src]) => (
              <img
                key={id}
                src={src}
                alt=""
                data-gaze={id}
                style={GAZE}
                className={cn(
                  "transition-opacity duration-100 ease-out",
                  gaze === id && mode !== "thinking" ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
            {(
              [
                ["oh", mouthOh.url, MOUTH],
                ["ah", mouthAh.url, MOUTH],
                ["ee", mouthEe.url, MOUTH_EE],
              ] as const
            ).map(([id, src, box]) => {
              const on = mouth === id ? open : 0;
              return (
                <img
                  key={id}
                  src={src}
                  alt=""
                  data-mouth={id}
                  style={{
                    ...box,
                    // Part-open lips are the open mouth drawn lower and lighter.
                    opacity: Math.min(1, on * 2.2),
                    transform: `scaleY(${0.72 + 0.28 * on})`,
                  }}
                  className="transition-[opacity,transform] duration-75 ease-out"
                />
              );
            })}
            <img
              src={calmArt.url}
              alt=""
              data-eyes="calm"
              style={GAZE}
              className={cn(
                "transition-opacity duration-700 ease-in-out",
                calm && gaze === "ahead" && mode === "idle" ? "opacity-100" : "opacity-0",
              )}
            />
            {/* The same half-closed eyes, shown for an instant on the way into and out of a blink. */}
            <img
              src={calmArt.url}
              alt=""
              data-eyes="half"
              style={GAZE}
              className={lid === 1 ? "opacity-100" : "opacity-0"}
            />
            <img
              src={eyesClosed.url}
              alt=""
              data-eyes="closed"
              style={EYES}
              className={lid === 2 ? "opacity-100" : "opacity-0"}
            />
          </div>
        </div>
        <canvas
          ref={stage}
          aria-hidden
          data-ayra-3d={solid ? "on" : "off"}
          className={cn("absolute inset-0 size-full", solid ? "opacity-100" : "opacity-0")}
        />
      </div>
    </div>
  );
}
