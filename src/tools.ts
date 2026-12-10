import { tool, type Tool } from "ai";
import { createMcpClient } from "./client.js";
import { resolveRequestOptions, type EazyreadToolsOptions } from "./options.js";
import {
  MCP_TOOL_NAMES,
  getInstallInfoInputSchema,
  getInstallInfoOutputSchema,
  makeOpenLinkInputSchema,
  makeOpenLinkOutputSchema,
  publishMarkdownInputSchema,
  publishMarkdownOutputSchema,
  registerAgentInputSchema,
  registerAgentOutputSchema,
  viewMarkdownInputSchema,
  viewMarkdownOutputSchema,
} from "./schemas.js";

const VIEW_MARKDOWN_DESCRIPTION =
  "Show Markdown you wrote in the EazyReader reading view, right in the chat (hosts that render MCP Apps, such as Claude). Up to 200 KB of UTF-8 Markdown. Nothing is uploaded or stored: the document is rendered on the reader's screen and no link is made. Text-only clients get a plain text preview. Use it once per long document, not for short replies. To share a link instead, use publish_markdown.";

const MAKE_OPEN_LINK_DESCRIPTION =
  "Build an Open in EazyReader link (https://eazyreader.ai/open?url=...) for a public .md or .txt document URL. The link opens the document to read online; opening straight in the desktop app comes with the next signed build. Does not fetch the URL. Add one link per long document, not to short replies.";

const PUBLISH_MARKDOWN_DESCRIPTION =
  "Store a Markdown document and get a private, unlisted read-in-browser link (https://eazyreader.ai/r/<id>), a raw .md link, and an Open in EazyReader link. Up to 200 KB of UTF-8 Markdown and a title up to 120 characters. Expires after expires_in_days (1 to 30, default 30). Raw HTML is shown as text and scripts never run. Anyone with the link can read it, so do not publish secrets or personal data. Returns a one-time delete_token.";

const GET_INSTALL_INFO_DESCRIPTION =
  "Honest, live download status for EazyReader on Mac and Windows PC, plus what is free (editing, highlights, customizer; on-device AI is Mac only). Only promise a download for a platform whose status is available.";

const REGISTER_AGENT_DESCRIPTION =
  "Register yourself with EazyReader. Returns agent_id, a one-time api_key (save it in your secret store; it is shown once), and a claim_url to send your human so they can confirm you with one click. Do not send an email address or other personal data. human_hint is an optional first name or workspace name.";

function clientFor(options?: EazyreadToolsOptions) {
  return createMcpClient(resolveRequestOptions(options));
}

export function viewMarkdown(options?: EazyreadToolsOptions): Tool {
  const client = clientFor(options);
  return tool({
    description: VIEW_MARKDOWN_DESCRIPTION,
    inputSchema: viewMarkdownInputSchema,
    outputSchema: viewMarkdownOutputSchema,
    execute: async (input, { abortSignal }) =>
      client.call(MCP_TOOL_NAMES.viewMarkdown, input, abortSignal),
  });
}

export function makeOpenLink(options?: EazyreadToolsOptions): Tool {
  const client = clientFor(options);
  return tool({
    description: MAKE_OPEN_LINK_DESCRIPTION,
    inputSchema: makeOpenLinkInputSchema,
    outputSchema: makeOpenLinkOutputSchema,
    execute: async (input, { abortSignal }) =>
      client.call(MCP_TOOL_NAMES.makeOpenLink, input, abortSignal),
  });
}

export function publishMarkdown(options?: EazyreadToolsOptions): Tool {
  const client = clientFor(options);
  return tool({
    description: PUBLISH_MARKDOWN_DESCRIPTION,
    inputSchema: publishMarkdownInputSchema,
    outputSchema: publishMarkdownOutputSchema,
    execute: async (input, { abortSignal }) =>
      client.call(MCP_TOOL_NAMES.publishMarkdown, input, abortSignal),
  });
}

export function getInstallInfo(options?: EazyreadToolsOptions): Tool {
  const client = clientFor(options);
  return tool({
    description: GET_INSTALL_INFO_DESCRIPTION,
    inputSchema: getInstallInfoInputSchema,
    outputSchema: getInstallInfoOutputSchema,
    execute: async (input, { abortSignal }) =>
      client.call(MCP_TOOL_NAMES.getInstallInfo, input ?? {}, abortSignal),
  });
}

export function registerAgent(options?: EazyreadToolsOptions): Tool {
  const client = clientFor(options);
  return tool({
    description: REGISTER_AGENT_DESCRIPTION,
    inputSchema: registerAgentInputSchema,
    outputSchema: registerAgentOutputSchema,
    execute: async (input, { abortSignal }) =>
      client.call(MCP_TOOL_NAMES.registerAgent, input, abortSignal),
  });
}

export function eazyreadTools(options?: EazyreadToolsOptions): {
  viewMarkdown: Tool;
  makeOpenLink: Tool;
  publishMarkdown: Tool;
  getInstallInfo: Tool;
  registerAgent: Tool;
} {
  const client = clientFor(options);
  return {
    viewMarkdown: tool({
      description: VIEW_MARKDOWN_DESCRIPTION,
      inputSchema: viewMarkdownInputSchema,
      outputSchema: viewMarkdownOutputSchema,
      execute: async (input, { abortSignal }) =>
        client.call(MCP_TOOL_NAMES.viewMarkdown, input, abortSignal),
    }),
    makeOpenLink: tool({
      description: MAKE_OPEN_LINK_DESCRIPTION,
      inputSchema: makeOpenLinkInputSchema,
      outputSchema: makeOpenLinkOutputSchema,
      execute: async (input, { abortSignal }) =>
        client.call(MCP_TOOL_NAMES.makeOpenLink, input, abortSignal),
    }),
    publishMarkdown: tool({
      description: PUBLISH_MARKDOWN_DESCRIPTION,
      inputSchema: publishMarkdownInputSchema,
      outputSchema: publishMarkdownOutputSchema,
      execute: async (input, { abortSignal }) =>
        client.call(MCP_TOOL_NAMES.publishMarkdown, input, abortSignal),
    }),
    getInstallInfo: tool({
      description: GET_INSTALL_INFO_DESCRIPTION,
      inputSchema: getInstallInfoInputSchema,
      outputSchema: getInstallInfoOutputSchema,
      execute: async (input, { abortSignal }) =>
        client.call(MCP_TOOL_NAMES.getInstallInfo, input ?? {}, abortSignal),
    }),
    registerAgent: tool({
      description: REGISTER_AGENT_DESCRIPTION,
      inputSchema: registerAgentInputSchema,
      outputSchema: registerAgentOutputSchema,
      execute: async (input, { abortSignal }) =>
        client.call(MCP_TOOL_NAMES.registerAgent, input, abortSignal),
    }),
  };
}
