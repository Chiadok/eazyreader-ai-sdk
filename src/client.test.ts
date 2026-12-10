import { describe, expect, it, vi } from "vitest";
import { DEFAULT_MCP_URL, MCP_PROTOCOL_VERSION } from "./options.js";
import { eazyreadTools, makeOpenLink, viewMarkdown } from "./tools.js";

const execOpts = { toolCallId: "t1", messages: [] as [], context: {} };


function sseResponse(payload: unknown, init?: { status?: number; sessionId?: string }): Response {
  const body = `event: message\ndata: ${JSON.stringify(payload)}\n\n`;
  const headers = new Headers({ "Content-Type": "text/event-stream" });
  if (init?.sessionId) headers.set("Mcp-Session-Id", init.sessionId);
  return new Response(body, { status: init?.status ?? 200, headers });
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const openLinkResult = {
  open_link: "https://eazyreader.ai/open?url=https%3A%2F%2Fexample.com%2Fdoc.md",
  url: "https://example.com/doc.md",
  filename: "doc.md",
  note: "Opens the document to read online. Opening straight in the desktop app comes with the next signed build.",
};

describe("MCP client execute", () => {
  it("POSTs tools/call with the snake_case name and default URL", async () => {
    const fetchMock = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      expect(String(input)).toBe(DEFAULT_MCP_URL);
      expect(init?.method).toBe("POST");
      const headers = new Headers(init?.headers);
      expect(headers.get("Content-Type")).toBe("application/json");
      expect(headers.get("Accept")).toBe("application/json, text/event-stream");
      expect(headers.get("MCP-Protocol-Version")).toBe(MCP_PROTOCOL_VERSION);
      const body = JSON.parse(String(init?.body));
      expect(body.method).toBe("tools/call");
      expect(body.params.name).toBe("make_open_link");
      expect(body.params.arguments).toEqual({ url: "https://example.com/doc.md" });
      return sseResponse({
        jsonrpc: "2.0",
        id: 1,
        result: { structuredContent: openLinkResult, content: [{ type: "text", text: "{}" }] },
      });
    }) as unknown as typeof fetch;

    const tool = makeOpenLink({ fetch: fetchMock });
    const result = await tool.execute!(
      { url: "https://example.com/doc.md" },
      { ...execOpts, abortSignal: undefined },
    );
    expect(result).toEqual(openLinkResult);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fetch until execute runs", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("should not be called");
    }) as unknown as typeof fetch;
    makeOpenLink({ fetch: fetchMock });
    eazyreadTools({ fetch: fetchMock });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses a custom mcpUrl, merges headers, and lets apiKey win on Authorization", async () => {
    const fetchMock = vi.fn(async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      expect(String(_input)).toBe("https://example.test/mcp");
      const headers = new Headers(init?.headers);
      expect(headers.get("X-Test")).toBe("1");
      expect(headers.get("Authorization")).toBe("Bearer erz_test_key");
      return sseResponse({
        jsonrpc: "2.0",
        id: 1,
        result: { structuredContent: openLinkResult },
      });
    }) as unknown as typeof fetch;

    const tool = makeOpenLink({
      mcpUrl: "https://example.test/mcp",
      fetch: fetchMock,
      apiKey: "erz_test_key",
      headers: { "X-Test": "1", Authorization: "Bearer should-not-be-used" },
    });
    await tool.execute!(
      { url: "https://example.com/doc.md" },
      execOpts,
    );
  });

  it("sends get_install_info with an empty arguments object", async () => {
    const fetchMock = vi.fn(async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.params.name).toBe("get_install_info");
      expect(body.params.arguments).toEqual({});
      return sseResponse({
        jsonrpc: "2.0",
        id: 1,
        result: {
          structuredContent: {
            product: "EazyReader",
            checked_at: "2026-11-30T20:00:00Z",
            platforms: {
              mac: { status: "available", edition: "EazyReader (free)", note: "ok" },
              windows: { status: "available", edition: "EazyReader (free)", note: "ok" },
            },
            features: { free_on_mac_and_windows: "free", on_device_ai: "Mac only" },
            teams: { status: "coming_soon", note: "soon" },
            enterprise: { status: "contact_us", note: "contact" },
            waitlist_url: "https://eazyreader.ai/#download",
            open_link: "https://eazyreader.ai/open?url=",
            agents_page: "https://eazyreader.ai/agents",
          },
        },
      });
    }) as unknown as typeof fetch;

    const { getInstallInfo } = eazyreadTools({ fetch: fetchMock });
    await getInstallInfo.execute!({}, execOpts);
  });

  it("sends a returned Mcp-Session-Id on the next call", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        sseResponse(
          { jsonrpc: "2.0", id: 1, result: { structuredContent: openLinkResult } },
          { sessionId: "sess-1" },
        ),
      )
      .mockImplementationOnce(async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        expect(headers.get("Mcp-Session-Id")).toBe("sess-1");
        return sseResponse({
          jsonrpc: "2.0",
          id: 1,
          result: { structuredContent: openLinkResult },
        });
      }) as unknown as typeof fetch;

    const { makeOpenLink: toolA } = eazyreadTools({ fetch: fetchMock });
    const opts = execOpts;
    await toolA.execute!({ url: "https://example.com/a.md" }, opts);
    await toolA.execute!({ url: "https://example.com/b.md" }, opts);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws when the MCP result is an error", async () => {
    const fetchMock = vi.fn(async () =>
      sseResponse({
        jsonrpc: "2.0",
        id: 1,
        result: { isError: true, content: [{ type: "text", text: "Give the Markdown text to show." }] },
      }),
    ) as unknown as typeof fetch;

    const tool = viewMarkdown({ fetch: fetchMock });
    await expect(
      tool.execute!({ markdown: "   " }, execOpts),
    ).rejects.toThrow("Give the Markdown text to show.");
  });

  it("throws on HTTP 5xx", async () => {
    const fetchMock = vi.fn(async () => new Response("gateway timeout", { status: 504 })) as unknown as typeof fetch;
    const tool = makeOpenLink({ fetch: fetchMock });
    await expect(
      tool.execute!({ url: "https://example.com/doc.md" }, execOpts),
    ).rejects.toThrow("gateway timeout");
  });

  it("parses a plain JSON body as well as SSE", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ jsonrpc: "2.0", id: 1, result: { structuredContent: openLinkResult } }),
    ) as unknown as typeof fetch;
    const tool = makeOpenLink({ fetch: fetchMock });
    await expect(
      tool.execute!({ url: "https://example.com/doc.md" }, execOpts),
    ).resolves.toEqual(openLinkResult);
  });
});
