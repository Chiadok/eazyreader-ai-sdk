import { expectTypeOf, describe, expect, it } from "vitest";
import {
  eazyreadTools,
  getInstallInfo,
  makeOpenLink,
  publishMarkdown,
  registerAgent,
  viewMarkdown,
  viewMarkdownInputSchema,
  makeOpenLinkInputSchema,
  publishMarkdownInputSchema,
  getInstallInfoInputSchema,
  registerAgentInputSchema,
  type ViewMarkdownOutput,
  type MakeOpenLinkOutput,
  type PublishMarkdownOutput,
  type GetInstallInfoOutput,
  type RegisterAgentOutput,
} from "./index.js";

describe("public exports and types", () => {
  it("exports the factory, named factories, and Zod schemas", () => {
    expect(typeof eazyreadTools).toBe("function");
    expect(typeof viewMarkdown).toBe("function");
    expect(typeof makeOpenLink).toBe("function");
    expect(typeof publishMarkdown).toBe("function");
    expect(typeof getInstallInfo).toBe("function");
    expect(typeof registerAgent).toBe("function");
    expect(viewMarkdownInputSchema).toBeDefined();
    expect(makeOpenLinkInputSchema).toBeDefined();
    expect(publishMarkdownInputSchema).toBeDefined();
    expect(getInstallInfoInputSchema).toBeDefined();
    expect(registerAgentInputSchema).toBeDefined();
  });

  it("eazyreadTools() returns the five constructed tools", () => {
    const tools = eazyreadTools();
    expect(Object.keys(tools).sort()).toEqual(
      ["getInstallInfo", "makeOpenLink", "publishMarkdown", "registerAgent", "viewMarkdown"].sort(),
    );
    expect(typeof tools.viewMarkdown.execute).toBe("function");
    expect(typeof tools.makeOpenLink.execute).toBe("function");
    expect(typeof tools.publishMarkdown.execute).toBe("function");
    expect(typeof tools.getInstallInfo.execute).toBe("function");
    expect(typeof tools.registerAgent.execute).toBe("function");
  });

  it("named exports are factories, not pre-built tools", () => {
    const a = viewMarkdown();
    const b = viewMarkdown();
    expect(a).not.toBe(b);
    expect(typeof a.execute).toBe("function");
  });

  it("types the factory keys and output shapes", () => {
    expectTypeOf(eazyreadTools).toBeFunction();
    const tools = eazyreadTools();
    expectTypeOf(tools).toHaveProperty("viewMarkdown");
    expectTypeOf(tools).toHaveProperty("makeOpenLink");
    expectTypeOf(tools).toHaveProperty("publishMarkdown");
    expectTypeOf(tools).toHaveProperty("getInstallInfo");
    expectTypeOf(tools).toHaveProperty("registerAgent");

    expectTypeOf<ViewMarkdownOutput>().toHaveProperty("title");
    expectTypeOf<ViewMarkdownOutput>().toHaveProperty("words");
    expectTypeOf<ViewMarkdownOutput>().toHaveProperty("reading_minutes");
    expectTypeOf<ViewMarkdownOutput>().toHaveProperty("bytes");
    expectTypeOf<ViewMarkdownOutput>().toHaveProperty("note");

    expectTypeOf<MakeOpenLinkOutput>().toHaveProperty("open_link");
    expectTypeOf<PublishMarkdownOutput>().toHaveProperty("delete_token");
    expectTypeOf<GetInstallInfoOutput>().toHaveProperty("product");
    expectTypeOf<RegisterAgentOutput>().toHaveProperty("api_key");
  });
});
