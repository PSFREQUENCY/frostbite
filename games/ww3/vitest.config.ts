import { packageVitestConfig } from "@repo/vitest-config";

export default packageVitestConfig({
  coverage: {
    // `main.ts` joins the page to the platform and is run (bundled) against a simulated platform by the integration test, which this
    // report does not instrument; `replay.ts` is the verifier's entry, run by the platform's own conformance and replay tests;
    // `view/stage.ts` makes the WebGL renderer and its post-processing, which needs a real graphics context that jsdom does not have (the
    // integration test proves the page carries on without one, and the stage is looked at in Chromium through the preview).
    exclude: ["src/main.ts", "src/replay.ts", "src/view/stage.ts"],
    include: ["src/**/*.ts"],
  },
  integrationTimeoutMs: 30_000,
});
