export const DEFAULT_MCP_URL = "https://eazyreader.ai/mcp";
export const MCP_PROTOCOL_VERSION = "2025-03-26";

export interface EazyreadToolsOptions {
  /** MCP endpoint. Default: https://eazyreader.ai/mcp */
  mcpUrl?: string;
  /** Injected fetch (tests, custom runtimes). Default: global fetch. */
  fetch?: typeof fetch;
  /**
   * Optional API key from register_agent (the `api_key` value, typically
   * starting with erz_). Sent as `Authorization: Bearer <apiKey>`.
   * The hosted MCP is publicly usable with no sign-in; a key only ties
   * publishes to a registered agent and applies the per-key limit.
   * Never log or print this value.
   */
  apiKey?: string;
  /** Extra headers merged into every MCP request (apiKey wins on Authorization). */
  headers?: Record<string, string>;
}

export interface ResolvedRequestOptions {
  mcpUrl: string;
  fetch: typeof fetch;
  headers: Record<string, string>;
}

export function resolveRequestOptions(
  options: EazyreadToolsOptions = {},
): ResolvedRequestOptions {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.apiKey) {
    headers.Authorization = `Bearer ${options.apiKey}`;
  }
  const fetchImpl = options.fetch ?? globalThis.fetch.bind(globalThis);
  if (typeof fetchImpl !== "function") {
    throw new Error("EazyReader tools need a fetch implementation.");
  }
  return {
    mcpUrl: options.mcpUrl ?? DEFAULT_MCP_URL,
    fetch: fetchImpl,
    headers,
  };
}
