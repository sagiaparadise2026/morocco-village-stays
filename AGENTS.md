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
- Public house data is read through server functions in `src/lib/houses.functions.ts` with the publishable server client; signed-in data (bookings, messages, owner/admin screens) is read in the browser with RLS. Why: SSR for public pages, RLS as the single access rule for private data.
- Booking totals, the platform commission, house status and subscription prices are set by database triggers, never trusted from the client; `src/lib/pricing.ts` mirrors the formula for display only. Why: money and moderation rules must not be forgeable.
- House photos live in the private `house-photos` bucket and are stored on the house as long-lived signed URLs. Why: public buckets are blocked in this workspace.
- All AI calls go through `src/lib/bladi-ia.server.ts` (streamResponse, JSON schema output). Why: one place for model, prompts and error handling.
