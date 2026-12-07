import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("uses standalone only for explicit container builds and excludes the private tree from traces", async () => {
  vi.stubEnv("DAYTRACE_STANDALONE", undefined);
  const { default: local } = await import("../../next.config");
  expect(local.output).toBeUndefined();

  vi.resetModules();
  vi.stubEnv("DAYTRACE_STANDALONE", "1");
  const { default: container } = await import("../../next.config");
  expect(container.output).toBe("standalone");
  expect(container.outputFileTracingExcludes?.["/*"]).toContain("./content/private/**/*");
  expect(container.outputFileTracingIncludes?.["/*"]).toEqual([
    "./content/fixtures/**/*", "./content/public/**/*",
  ]);
  expect(container.outputFileTracingIncludes?.["/share/og"]).toContain("./assets/share/Daytrace-Share.woff");
});
