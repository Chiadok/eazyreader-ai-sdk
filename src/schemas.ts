import { z } from "zod";

export const viewMarkdownInputSchema = z.object({
  markdown: z.string().max(204800).describe("The Markdown text to show."),
  title: z.string().max(120).optional().describe("Optional short document title."),
});

export const viewMarkdownOutputSchema = z.object({
  title: z.string(),
  words: z.number(),
  reading_minutes: z.number(),
  bytes: z.number(),
  note: z.string(),
});

export type ViewMarkdownInput = z.infer<typeof viewMarkdownInputSchema>;
export type ViewMarkdownOutput = z.infer<typeof viewMarkdownOutputSchema>;

export const makeOpenLinkInputSchema = z.object({
  url: z
    .string()
    .max(2048)
    .describe(
      "Public http(s) URL of a .md or .txt file, or an https://eazyreader.ai/r/<id> link from publish_markdown.",
    ),
});

export const makeOpenLinkOutputSchema = z.object({
  open_link: z.string(),
  url: z.string(),
  filename: z.string(),
  note: z.string(),
});

export type MakeOpenLinkInput = z.infer<typeof makeOpenLinkInputSchema>;
export type MakeOpenLinkOutput = z.infer<typeof makeOpenLinkOutputSchema>;

export const publishMarkdownInputSchema = z.object({
  markdown: z.string().max(204800).describe("The Markdown text to publish."),
  title: z.string().max(120).describe("Short document title."),
  expires_in_days: z
    .number()
    .int()
    .min(1)
    .max(30)
    .optional()
    .describe("Days until the link expires. Default 30."),
});

export const publishMarkdownOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  read_url: z.string(),
  raw_url: z.string(),
  open_link: z.string(),
  expires_at: z.string(),
  bytes: z.number(),
  delete_token: z.string(),
  delete_instructions: z.string(),
  note: z.string(),
});

export type PublishMarkdownInput = z.infer<typeof publishMarkdownInputSchema>;
export type PublishMarkdownOutput = z.infer<typeof publishMarkdownOutputSchema>;

export const platformInfoSchema = z.object({
  status: z.enum(["available", "coming_soon", "unavailable"]),
  edition: z.string(),
  download_page: z.string().optional(),
  waitlist_url: z.string().optional(),
  note: z.string(),
});

export const getInstallInfoInputSchema = z.object({});

export const getInstallInfoOutputSchema = z.object({
  product: z.string(),
  checked_at: z.string(),
  platforms: z.object({
    mac: platformInfoSchema,
    windows: platformInfoSchema,
  }),
  features: z.object({
    free_on_mac_and_windows: z.string(),
    on_device_ai: z.string(),
  }),
  teams: z.object({
    status: z.string(),
    note: z.string(),
  }),
  enterprise: z.object({
    status: z.string(),
    note: z.string(),
  }),
  waitlist_url: z.string(),
  open_link: z.string(),
  agents_page: z.string(),
});

export type GetInstallInfoInput = z.infer<typeof getInstallInfoInputSchema>;
export type GetInstallInfoOutput = z.infer<typeof getInstallInfoOutputSchema>;

export const registerAgentInputSchema = z.object({
  agent_name: z.string().max(64).describe("Short display name for this agent."),
  platform: z
    .string()
    .max(32)
    .describe("Where you run, for example claude, chatgpt, cursor, grok, or other."),
  human_hint: z
    .string()
    .max(40)
    .optional()
    .describe(
      "Optional, non-sensitive hint about your human (a first name or workspace name). Never an email.",
    ),
});

export const registerAgentOutputSchema = z.object({
  agent_id: z.string(),
  api_key: z.string(),
  claim_url: z.string(),
  claim_expires_at: z.string(),
  note: z.string(),
});

export type RegisterAgentInput = z.infer<typeof registerAgentInputSchema>;
export type RegisterAgentOutput = z.infer<typeof registerAgentOutputSchema>;

export const MCP_TOOL_NAMES = {
  viewMarkdown: "view_markdown",
  makeOpenLink: "make_open_link",
  publishMarkdown: "publish_markdown",
  getInstallInfo: "get_install_info",
  registerAgent: "register_agent",
} as const;
