<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- This app is only the AYRA agent sidebar, first copied from the `design-before-code` repo and now changed here at the user's request: keep its parts in `src/components/agent`, `src/components/ceo` and `src/lib/ceo`, and page-level layout in `src/routes/index.tsx`. Why: the panel stays easy to carry back to the source project.
- AYRA's face is one portrait plus expression patches cut from edits of that same portrait and placed by percentage in `ayra-figure.tsx`; a new expression is a new patch, never a new portrait. Why: her look must stay identical across expressions.
- Raised controls use the `key-3d`, `tray-3d`, `well-3d` and `icon-3d` utilities in `src/styles.css`. Why: one place defines the 3D look.
- All saved panel state goes through the zustand store in `src/lib/ceo/store.ts` (browser storage, rehydrated on mount). Why: one place to swap persistence later.
- AI calls run in server functions in `src/lib/ceo/*.functions.ts` through `@lovable.dev/ai-gateway`; the panel calls them with `useServerFn`. Why: the AI key stays on the server.
