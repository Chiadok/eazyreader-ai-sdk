# @eazyreader/ai-sdk

EazyReader tools for the Vercel AI SDK. Show long Markdown in a calm reading view, build Open in EazyReader links, and publish an unlisted, expiring reading link.

EazyReader is a free Markdown reader for Mac and PC.

This package is a companion to the `eazyread` CLI.

[![npm](https://img.shields.io/npm/v/@eazyreader/ai-sdk)](https://www.npmjs.com/package/@eazyreader/ai-sdk) [![license](https://img.shields.io/npm/l/@eazyreader/ai-sdk)](LICENSE)

This is the AI SDK package. The CLI is [`eazyread`](https://www.npmjs.com/package/eazyread), a separate install.

## Install

Node 22 or later. The package is ESM only. `ai` and `zod` are peer dependencies.

```bash
npm install @eazyreader/ai-sdk ai zod
```

```bash
pnpm add @eazyreader/ai-sdk ai zod
```

```bash
yarn add @eazyreader/ai-sdk ai zod
```

```bash
bun add @eazyreader/ai-sdk ai zod
```

## Quickstart

```ts
import { generateText, isStepCount } from "ai";
import { eazyreadTools } from "@eazyreader/ai-sdk";

const { viewMarkdown, makeOpenLink, getInstallInfo } = eazyreadTools();

const { text } = await generateText({
  model: "anthropic/claude-sonnet-5.5",
  prompt: "Show this Markdown in a readable view: # Notes\n\nA long planning doc...",
  tools: { viewMarkdown, makeOpenLink, getInstallInfo },
  stopWhen: isStepCount(5),
});
```

You can also import one named factory:

```ts
import { viewMarkdown } from "@eazyreader/ai-sdk";

const tools = { viewMarkdown: viewMarkdown() };
```

## Options

`eazyreadTools(options)` and each named factory accept the same options:

- `mcpUrl`: MCP endpoint. Default `https://eazyreader.ai/mcp`.
- `fetch`: a custom `fetch` implementation (useful in tests).
- `apiKey`: optional key returned by `registerAgent`. Sent as `Authorization: Bearer <apiKey>`. The hosted MCP is usable with no sign-in. A key only ties publishes to a registered agent.
- `headers`: extra headers merged into every MCP request. If both `headers.Authorization` and `apiKey` are set, `apiKey` wins.

This package adds no telemetry of its own. The only network call is the MCP `tools/call` for the tool you ran.

## Tools

JavaScript names are camelCase. On the wire the package calls the matching MCP tool name in snake_case.

### viewMarkdown (`view_markdown`)

Show Markdown in the EazyReader reading view. Up to 200 KB. Nothing is uploaded or stored.

Input: `markdown` (required string), `title` (optional string, up to 120 characters).

Output: `title`, `words`, `reading_minutes`, `bytes`, `note`.

On hosts that render MCP Apps (for example Claude), the MCP tool can show the reading view in the chat. An AI SDK `generateText` or `streamText` caller does not get that in-chat UI. The tool still returns the structured result from the same MCP tool. To give a person a link instead, use `publishMarkdown` or `makeOpenLink`.

```ts
import { viewMarkdown } from "@eazyreader/ai-sdk";

const { viewMarkdown: view } = { viewMarkdown: viewMarkdown() };
```

### makeOpenLink (`make_open_link`)

Turn a public `.md` or `.txt` URL into an Open in EazyReader link. This tool does not fetch the URL. Add one link per long document, not to short replies.

Input: `url` (required string, up to 2048 characters).

Output: `open_link`, `url`, `filename`, `note`.

### publishMarkdown (`publish_markdown`)

Store Markdown and get a private, unlisted, expiring reading link, a raw `.md` link, and an Open in EazyReader link. Up to 200 KB. Expires in 1 to 30 days (default 30).

Input: `markdown` (required), `title` (required, up to 120 characters), `expires_in_days` (optional integer, 1 to 30).

Output includes `read_url`, `open_link`, `expires_at`, and a one-time `delete_token`. Do not log the delete token in shared traces.

Only call this when the person has agreed. Anyone with the link can read the document, so do not publish secrets or personal data. Apps can use the AI SDK `toolApproval` helper for this tool.

### getInstallInfo (`get_install_info`)

Read-only live download status for EazyReader on Mac and Windows PC, plus what is free. Only promise a download for a platform whose status is available.

Input: none (empty object).

Output includes `product`, `checked_at`, `platforms`, `features`, `teams`, `enterprise`, and `agents_page`.

### registerAgent (`register_agent`)

Register an agent and get a `claim_url` for your human, plus a one-time `api_key`. Save the key in a secret store. It is shown once. Do not log it.

Input: `agent_name` (required, up to 64 characters), `platform` (required, up to 32 characters), `human_hint` (optional, up to 40 characters). `human_hint` is a first name or workspace name only. Never send an email address or other personal data.

Apps can use `toolApproval` for this tool.

## Privacy

- `viewMarkdown` does not upload or store the document.
- `makeOpenLink` does not fetch the URL.
- `publishMarkdown` stores Markdown at an unlisted, expiring link. Anyone with the link can read it. Do not publish secrets or personal data. Only call it when the person agrees.
- `getInstallInfo` is read-only live status.
- `registerAgent` must not be sent an email address or other personal data.
- This package adds no telemetry of its own.

See the Privacy Notice and Terms of Use at [eazyreader.ai](https://eazyreader.ai/).

## MCP hosts

If you want these tools inside Claude, Cursor, Codex, or similar, add the hosted MCP server at `https://eazyreader.ai/mcp` directly. This page is only for the AI SDK package.

## Links

- Source: https://github.com/Chiadok/eazyreader-ai-sdk
- Issues: https://github.com/Chiadok/eazyreader-ai-sdk/issues
- CLI: [eazyread](https://www.npmjs.com/package/eazyread)
- Docs: https://eazyreader.ai/agents/ai-sdk

## License

MIT
