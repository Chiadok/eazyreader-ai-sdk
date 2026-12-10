import { generateText, isStepCount } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { eazyreadTools } from "./tools.js";

const usage = {
  inputTokens: {
    total: 10,
    noCache: 10,
    cacheRead: undefined,
    cacheWrite: undefined,
  },
  outputTokens: {
    total: 5,
    text: 5,
    reasoning: undefined,
  },
};

const fixtures = {
  viewMarkdown: {
    input: { markdown: "# Notes\n\nA long planning doc about the launch.", title: "Notes" },
    output: {
      title: "Notes",
      words: 8,
      reading_minutes: 1,
      bytes: 48,
      note: "Shown in the EazyReader reading view where the host supports MCP Apps. Nothing was uploaded or stored.",
    },
  },
  makeOpenLink: {
    input: { url: "https://example.com/plan.md" },
    output: {
      open_link: "https://eazyreader.ai/open?url=https%3A%2F%2Fexample.com%2Fplan.md",
      url: "https://example.com/plan.md",
      filename: "plan.md",
      note: "Opens the document to read online.",
    },
  },
  publishMarkdown: {
    input: { markdown: "# Notes\n\nBody", title: "Notes", expires_in_days: 7 },
    output: {
      id: "doc_test",
      title: "Notes",
      read_url: "https://eazyreader.ai/r/doc_test",
      raw_url: "https://eazyreader.ai/r/doc_test.md",
      open_link: "https://eazyreader.ai/open?url=https%3A%2F%2Feazyreader.ai%2Fr%2Fdoc_test",
      expires_at: "2026-12-07T00:00:00.000Z",
      bytes: 16,
      delete_token: "del_test",
      delete_instructions: "POST the delete_token to remove the document.",
      note: "Unlisted expiring link.",
    },
  },
  getInstallInfo: {
    input: {},
    output: {
      product: "EazyReader",
      checked_at: "2026-11-30T20:00:00.000Z",
      platforms: {
        mac: { status: "available", edition: "EazyReader (free)", note: "ok" },
        windows: { status: "available", edition: "EazyReader (free)", note: "ok" },
      },
      features: {
        free_on_mac_and_windows: "Reading Markdown is free on Mac and Windows.",
        on_device_ai: "On-device AI is Mac only.",
      },
      teams: { status: "coming_soon", note: "Coming soon." },
      enterprise: { status: "contact_us", note: "Contact us." },
      waitlist_url: "https://eazyreader.ai/#download",
      open_link: "The Open in EazyReader link is live.",
      agents_page: "https://eazyreader.ai/agents",
    },
  },
  registerAgent: {
    input: { agent_name: "Test Bot", platform: "cursor", human_hint: "Sam" },
    output: {
      agent_id: "agt_test",
      api_key: "erz_test",
      claim_url: "https://eazyreader.ai/claim/test",
      claim_expires_at: "2026-12-07T00:00:00.000Z",
      note: "Save the api_key in your secret store.",
    },
  },
} as const;

const mcpNames = {
  viewMarkdown: "view_markdown",
  makeOpenLink: "make_open_link",
  publishMarkdown: "publish_markdown",
  getInstallInfo: "get_install_info",
  registerAgent: "register_agent",
} as const;

type ToolKey = keyof typeof fixtures;

function mockFetchFor(toolName: ToolKey) {
  return vi.fn(async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    expect(body.method).toBe("tools/call");
    expect(body.params.name).toBe(mcpNames[toolName]);
    expect(body.params.arguments).toEqual(fixtures[toolName].input);
    const payload = {
      jsonrpc: "2.0",
      id: 1,
      result: {
        structuredContent: fixtures[toolName].output,
        content: [{ type: "text", text: JSON.stringify(fixtures[toolName].output, null, 2) }],
      },
    };
    return new Response(`event: message\ndata: ${JSON.stringify(payload)}\n\n`, {
      status: 200,
      headers: { "Content-Type": "text/event-stream" },
    });
  }) as unknown as typeof fetch;
}

describe("generateText with MockLanguageModelV4", () => {
  for (const toolName of Object.keys(fixtures) as ToolKey[]) {
    it(`calls ${toolName} through generateText and uses the snake_case MCP name`, async () => {
      const fetchMock = mockFetchFor(toolName);
      const built = eazyreadTools({ fetch: fetchMock });
      const model = new MockLanguageModelV4({
        doGenerate: [
          {
            content: [
              {
                type: "tool-call",
                toolCallId: "call-1",
                toolName,
                input: JSON.stringify(fixtures[toolName].input),
              },
            ],
            finishReason: { unified: "tool-calls", raw: undefined },
            usage,
            warnings: [],
          },
          {
            content: [{ type: "text", text: `used ${toolName}` }],
            finishReason: { unified: "stop", raw: undefined },
            usage,
            warnings: [],
          },
        ],
      });

      const result = await generateText({
        model,
        prompt: "Use the EazyReader tool.",
        tools: { [toolName]: built[toolName] },
        stopWhen: isStepCount(3),
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(result.text).toBe(`used ${toolName}`);
      expect(model.doGenerateCalls).toHaveLength(2);
      const toolResults = result.steps.flatMap((step) => step.toolResults ?? []);
      expect(toolResults.length).toBeGreaterThan(0);
    });
  }

  it("accepts the object from eazyreadTools() and runs getInstallInfo", async () => {
    const fetchMock = mockFetchFor("getInstallInfo");
    const tools = eazyreadTools({ fetch: fetchMock });
    const model = new MockLanguageModelV4({
      doGenerate: [
        {
          content: [
            {
              type: "tool-call",
              toolCallId: "call-1",
              toolName: "getInstallInfo",
              input: "{}",
            },
          ],
          finishReason: { unified: "tool-calls", raw: undefined },
          usage,
          warnings: [],
        },
        {
          content: [{ type: "text", text: "EazyReader is free for Mac and PC." }],
          finishReason: { unified: "stop", raw: undefined },
          usage,
          warnings: [],
        },
      ],
    });

    const result = await generateText({
      model,
      prompt: "What can people download?",
      tools,
      stopWhen: isStepCount(3),
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.text).toBe("EazyReader is free for Mac and PC.");
  });
});
