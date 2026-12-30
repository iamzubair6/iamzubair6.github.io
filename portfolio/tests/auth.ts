import { strict as assert } from "node:assert";
import { githubLogin, type Access } from "../server/auth.ts";
const origin = "https://portfolio.example";
const env: Access = {
  STUDIO_ORIGIN: origin,
  GITHUB_CLIENT_ID: "test-id",
  GITHUB_CLIENT_SECRET: "test-secret",
  PORTFOLIO_DB: {
    prepare() {
      return {
        bind() {
          return {};
        },
      };
    },
    async batch() {
      return [];
    },
  } as unknown as Access["PORTFOLIO_DB"],
};
const begin = await githubLogin(new Request(origin + "/auth/github"), env);
assert.equal(begin.status, 302);
assert.equal(
  (await githubLogin(new Request("https://different.example/auth/github"), env))
    .status,
  403,
);
const target = new URL(begin.headers.get("Location")!);
assert.equal(target.origin, "https://github.com");
assert.equal(target.searchParams.get("code_challenge_method"), "S256");
const cookie = begin.headers.get("set-cookie")!.split(";")[0];
const state = target.searchParams.get("state")!;
const finish = (s: string) =>
  githubLogin(
    new Request(origin + "/auth/callback?code=test&state=" + s, {
      headers: { cookie },
    }),
    env,
  );
const previous = globalThis.fetch;
let id = 1234;
let attempts = 0;
try {
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    if (req.url === "https://github.com/login/oauth/access_token") {
      attempts++;
      assert.ok((await req.formData()).get("code_verifier"));
      return Response.json({
        access_token: "example",
        token_type: "bearer",
        scope: "",
      });
    }
    assert.equal(req.url, "https://api.github.com/user");
    return Response.json({ id });
  };
  assert.equal((await finish("wrong")).status, 403);
  assert.equal(attempts, 0);
  assert.equal((await finish(state)).status, 403);
  id = 67875397;
  const success = await finish(state);
  assert.equal(success.status, 303);
  assert.equal(success.headers.get("location"), "/admin");
  assert.match(success.headers.get("Set-Cookie")!, /__Host-zr-owner=.+Secure/);
  console.log(
    "Mock OAuth callback, wrong state, wrong account, host and session checks passed",
  );
} finally {
  globalThis.fetch = previous;
}
