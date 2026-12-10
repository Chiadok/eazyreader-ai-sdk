import { describe, expect, it } from "vitest";
import {
  getInstallInfoInputSchema,
  makeOpenLinkInputSchema,
  publishMarkdownInputSchema,
  registerAgentInputSchema,
  viewMarkdownInputSchema,
  viewMarkdownOutputSchema,
} from "./schemas.js";

describe("viewMarkdownInputSchema", () => {
  it("accepts markdown only", () => {
    expect(viewMarkdownInputSchema.parse({ markdown: "# Title\n\nHello" })).toEqual({
      markdown: "# Title\n\nHello",
    });
  });

  it("accepts an optional title", () => {
    const parsed = viewMarkdownInputSchema.parse({ markdown: "Hi", title: "Notes" });
    expect(parsed.title).toBe("Notes");
  });

  it("rejects missing markdown", () => {
    expect(() => viewMarkdownInputSchema.parse({})).toThrow();
  });

  it("rejects markdown longer than 204800 characters", () => {
    expect(() => viewMarkdownInputSchema.parse({ markdown: "x".repeat(204801) })).toThrow();
  });

  it("rejects a title longer than 120 characters", () => {
    expect(() =>
      viewMarkdownInputSchema.parse({ markdown: "Hi", title: "t".repeat(121) }),
    ).toThrow();
  });
});

describe("makeOpenLinkInputSchema", () => {
  it("accepts a url", () => {
    const url = "https://example.com/doc.md";
    expect(makeOpenLinkInputSchema.parse({ url })).toEqual({ url });
  });

  it("rejects a missing url", () => {
    expect(() => makeOpenLinkInputSchema.parse({})).toThrow();
  });

  it("rejects a url longer than 2048 characters", () => {
    expect(() => makeOpenLinkInputSchema.parse({ url: `https://example.com/${"a".repeat(2048)}` })).toThrow();
  });
});

describe("publishMarkdownInputSchema", () => {
  const base = { markdown: "# Doc\n\nBody", title: "Doc" };

  it("accepts required fields without expiry", () => {
    expect(publishMarkdownInputSchema.parse(base)).toEqual(base);
  });

  it("accepts expires_in_days from 1 to 30", () => {
    expect(publishMarkdownInputSchema.parse({ ...base, expires_in_days: 1 }).expires_in_days).toBe(1);
    expect(publishMarkdownInputSchema.parse({ ...base, expires_in_days: 30 }).expires_in_days).toBe(30);
  });

  it("rejects missing title", () => {
    expect(() => publishMarkdownInputSchema.parse({ markdown: "Hi" })).toThrow();
  });

  it("rejects expires_in_days outside 1 to 30", () => {
    expect(() => publishMarkdownInputSchema.parse({ ...base, expires_in_days: 0 })).toThrow();
    expect(() => publishMarkdownInputSchema.parse({ ...base, expires_in_days: 31 })).toThrow();
  });

  it("rejects a non-integer expiry", () => {
    expect(() => publishMarkdownInputSchema.parse({ ...base, expires_in_days: 1.5 })).toThrow();
  });
});

describe("getInstallInfoInputSchema", () => {
  it("accepts an empty object", () => {
    expect(getInstallInfoInputSchema.parse({})).toEqual({});
  });
});

describe("registerAgentInputSchema", () => {
  const base = { agent_name: "Research Bot", platform: "cursor" };

  it("accepts required fields", () => {
    expect(registerAgentInputSchema.parse(base)).toEqual(base);
  });

  it("accepts an optional human_hint", () => {
    expect(
      registerAgentInputSchema.parse({ ...base, human_hint: "Alex" }).human_hint,
    ).toBe("Alex");
  });

  it("rejects a missing platform", () => {
    expect(() => registerAgentInputSchema.parse({ agent_name: "Bot" })).toThrow();
  });

  it("rejects an agent_name longer than 64 characters", () => {
    expect(() => registerAgentInputSchema.parse({ ...base, agent_name: "n".repeat(65) })).toThrow();
  });

  it("rejects a platform longer than 32 characters", () => {
    expect(() => registerAgentInputSchema.parse({ ...base, platform: "p".repeat(33) })).toThrow();
  });

  it("rejects a human_hint longer than 40 characters", () => {
    expect(() =>
      registerAgentInputSchema.parse({ ...base, human_hint: "h".repeat(41) }),
    ).toThrow();
  });
});

describe("viewMarkdownOutputSchema", () => {
  it("accepts the live structured shape", () => {
    expect(
      viewMarkdownOutputSchema.parse({
        title: "Notes",
        words: 12,
        reading_minutes: 1,
        bytes: 40,
        note: "Shown in the EazyReader reading view where the host supports MCP Apps. Nothing was uploaded or stored.",
      }),
    ).toMatchObject({ title: "Notes", words: 12 });
  });
});
