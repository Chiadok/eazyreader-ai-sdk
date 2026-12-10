import { MCP_PROTOCOL_VERSION, type ResolvedRequestOptions } from "./options.js";

type JsonRpcError = { code?: number; message?: string };
type McpContent = { type?: string; text?: string };
type McpToolResult = {
  isError?: boolean;
  content?: McpContent[];
  structuredContent?: unknown;
};
type JsonRpcResponse = {
  jsonrpc?: string;
  id?: unknown;
  result?: McpToolResult;
  error?: JsonRpcError;
};

export interface McpCallContext extends ResolvedRequestOptions {
  sessionId?: string;
  onSessionId?: (id: string) => void;
}

function textFromContent(content: McpContent[] | undefined): string | undefined {
  if (!content) return undefined;
  const parts = content
    .map((item) => (typeof item?.text === "string" ? item.text : ""))
    .filter(Boolean);
  return parts.length ? parts.join("\n") : undefined;
}

function parseJsonRpc(raw: string): JsonRpcResponse {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("EazyReader MCP returned an empty response.");
  }

  const isSse =
    trimmed.startsWith("event:") ||
    trimmed.startsWith("data:") ||
    trimmed.includes("\ndata:");

  if (isSse) {
    const payloads: JsonRpcResponse[] = [];
    for (const line of trimmed.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      payloads.push(JSON.parse(data) as JsonRpcResponse);
    }
    if (payloads.length === 0) {
      throw new Error("EazyReader MCP returned an empty event stream.");
    }
    return payloads[payloads.length - 1]!;
  }

  return JSON.parse(trimmed) as JsonRpcResponse;
}

export async function callMcpTool<T>(
  ctx: McpCallContext,
  name: string,
  args: unknown,
  abortSignal?: AbortSignal,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
    ...ctx.headers,
  };
  if (ctx.sessionId) {
    headers["Mcp-Session-Id"] = ctx.sessionId;
  }

  const body = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args ?? {} },
  };

  const res = await ctx.fetch(ctx.mcpUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: abortSignal,
  });

  const sessionHeader = res.headers.get("Mcp-Session-Id") ?? res.headers.get("mcp-session-id");
  if (sessionHeader && ctx.onSessionId) {
    ctx.onSessionId(sessionHeader);
  }

  const raw = await res.text();
  if (!res.ok) {
    const message = raw.trim() || `EazyReader MCP request failed with HTTP ${res.status}.`;
    throw new Error(message);
  }

  let rpc: JsonRpcResponse;
  try {
    rpc = parseJsonRpc(raw);
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("EazyReader MCP")) throw err;
    throw new Error("EazyReader MCP returned a response that was not valid JSON.");
  }

  if (rpc.error) {
    throw new Error(rpc.error.message || "EazyReader MCP request failed.");
  }

  const result = rpc.result;
  if (!result) {
    throw new Error("EazyReader MCP tool returned no result.");
  }
  if (result.isError) {
    throw new Error(textFromContent(result.content) || "EazyReader MCP tool returned an error.");
  }
  if (result.structuredContent != null) {
    return result.structuredContent as T;
  }

  const text = textFromContent(result.content);
  if (text) {
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error("EazyReader MCP tool returned no structured result.");
    }
  }

  throw new Error("EazyReader MCP tool returned no structured result.");
}

export function createMcpClient(resolved: ResolvedRequestOptions) {
  let sessionId: string | undefined;
  return {
    call<T>(name: string, args: unknown, abortSignal?: AbortSignal): Promise<T> {
      return callMcpTool<T>(
        {
          ...resolved,
          sessionId,
          onSessionId: (id) => {
            sessionId = id;
          },
        },
        name,
        args,
        abortSignal,
      );
    },
  };
}
