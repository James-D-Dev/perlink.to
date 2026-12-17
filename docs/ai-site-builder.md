# AI site builder

`/dashboard/ai-builder` (and a card on the first step of `/dashboard/new`):
the owner describes the site in a few lines, Claude asks for missing facts
(at most 2 rounds of up to 4 questions), builds the page, shows a live
preview, takes changes, and the site is created as a draft like any other.

## Pieces

- `server/utils/aiSite/prompt.ts`: system prompt and the two tools
  (`ask_user`, `build_site`). The prompt lists every template (the look) and
  every block the AI may use; it holds no per-user data, so it is cached.
- `server/utils/aiSite/blocks.ts`: the blocks the AI may use, a line on each
  for the prompt, and a zod schema per block to check what it wrote. Blocks
  that need photos (album, press logos), posts (blog) or a bank QR are left
  for the editor.
- `server/utils/aiSite/builder.ts`: one turn of the conversation. A build that
  fails the checks goes back to Claude to fix (twice at most); a build that
  hits the content-scan rules (`utils/contentScan`) is refused.
- `server/api/ai-site/chat.post.ts`: answers as lines of JSON (chat id, a
  ping every 4 s while Claude works, then the result), so a slow build never
  hits a proxy's silent-response timeout.
- `ai_site_chats` (migration 0055): the conversation, the last site built,
  token counts. Kept on the server so the history can't be altered.

## Settings

- `NUXT_ANTHROPIC_API_KEY` (Cloudflare Pages secret). Without it the builder
  and its entry card are hidden.
- Model `claude-opus-5-5`, effort `medium`, server-side refusal fallback on.
- Builds a day: free 3, starter 15, plus 25, max 40 (`BUILDS_PER_DAY`);
  25 turns per conversation.
- Sites from an occasion template still need its pack to publish: the
  template the AI picks is kept as `fromTemplate`.
