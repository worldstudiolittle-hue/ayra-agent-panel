import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { AyraPanel } from "@/components/ceo/ayra-panel";
import { useCeo } from "@/lib/ceo/store";

const title = "AYRA AI CEO | Software Vala";
const description =
  "AYRA's agent panel: her living portrait, the Key, Brain, Task and Mic tools, her updates, mode and message box.";

export const Route = createFileRoute("/")({
  // v: the page AYRA last pointed at. The workspace itself is not part of this project.
  validateSearch: z.object({
    v: z.string().optional().catch(undefined),
    split: z.string().optional().catch(undefined),
  }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AyraOnly,
});

/** Below this width the panel fills the screen, as it does on a phone in the full workspace. */
const PHONE = 900;

/** Only AYRA's sidebar, docked on the right at the width it has in the full workspace. */
function AyraOnly() {
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    void Promise.resolve(useCeo.persist.rehydrate()).then(() => setReady(true));
    const fit = () => setPhone(window.innerWidth < PHONE);
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <main className="flex h-dvh justify-end overflow-hidden bg-linear-to-br from-navy to-background">
      <h1 className="sr-only">AYRA AI CEO</h1>
      {ready && (
        <div className="h-full w-full min-[900px]:w-[424px] min-[900px]:p-3">
          <AyraPanel phone={phone} />
        </div>
      )}
    </main>
  );
}
