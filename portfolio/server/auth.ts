import * as oauth from "oauth4webapi";
import type { D1Database } from "@cloudflare/workers-types";

export interface Access {
  PORTFOLIO_DB: D1Database;
  LOCAL_ORIGIN?: string;
  LOCAL_KEY?: string;
  STUDIO_ORIGIN?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
}
const github = {
  issuer: "https://github.com",
  token_endpoint: "https://github.com/login/oauth/access_token",
};
const owner = 67875397;
export const localAllowed = (url: URL, env: Access) =>
  url.origin === env.LOCAL_ORIGIN &&
  url.hostname === "127.0.0.1" &&
  url.protocol === "http:" &&
  (env.LOCAL_KEY?.length ?? 0) >= 32;
export const remoteAllowed = (url: URL, env: Access) =>
  url.protocol === "https:" && url.origin === env.STUDIO_ORIGIN;
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};
const disabled = () =>
  new Response("Studio access unavailable on this hostname.", {
    status: 403,
    headers,
  });
const callback = "/auth/callback";
const transient = "__Host-zr-flow";
const cookie = (req: Request, name: string) =>
  req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((x) => x.startsWith(name + "="))
    ?.slice(name.length + 1);
export async function hash(input: string) {
  const raw = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return Array.from(new Uint8Array(raw), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
export const sessionName = (remote: boolean) =>
  remote ? "__Host-zr-owner" : "owner";
export async function sessionToken(req: Request, remote: boolean) {
  const token = cookie(req, sessionName(remote));
  return token && /^[a-f0-9-]{36}$/.test(token) ? hash(token) : null;
}
export async function issue(db: D1Database, remote: boolean) {
  const token = crypto.randomUUID();
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires<=?").bind(Date.now()),
    db
      .prepare("INSERT INTO sessions VALUES(?,?)")
      .bind(await hash(token), Date.now() + 28800000),
  ]);
  return (
    sessionName(remote) +
    "=" +
    token +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800" +
    (remote ? "; Secure" : "")
  );
}
export async function githubLogin(req: Request, env: Access) {
  const url = new URL(req.url);
  const client_id = env.GITHUB_CLIENT_ID,
    secret = env.GITHUB_CLIENT_SECRET;
  if (!remoteAllowed(url, env) || !client_id || !secret) return disabled();
  const redirect_uri = url.origin + callback;
  if (url.pathname === "/auth/github") {
    const state = oauth.generateRandomState(),
      verifier = oauth.generateRandomCodeVerifier();
    const q = new URLSearchParams({
      client_id,
      redirect_uri,
      state,
      response_type: "code",
      code_challenge_method: "S256",
      code_challenge: await oauth.calculatePKCECodeChallenge(verifier),
    });
    return new Response(null, {
      status: 302,
      headers: {
        ...headers,
        Location: "https://github.com/login/oauth/authorize?" + q,
        "Set-Cookie":
          transient +
          "=" +
          state +
          "." +
          verifier +
          "; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=600",
      },
    });
  }
  const [state, verifier] = (cookie(req, transient) ?? "").split(".");
  const result = new Headers(headers);
  result.append(
    "Set-Cookie",
    transient + "=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Lax",
  );
  try {
    if (!state || !verifier || url.pathname !== callback) throw Error();
    const client = { client_id };
    const params = oauth.validateAuthResponse(github, client, url, state);
    const exchange = await oauth.authorizationCodeGrantRequest(
      github,
      client,
      oauth.ClientSecretPost(secret),
      params,
      redirect_uri,
      verifier,
      { headers: { accept: "application/json", "user-agent": "ZR-Portfolio" } },
    );
    const tokens = await oauth.processAuthorizationCodeResponse(
      github,
      client,
      exchange,
    );
    const profile = await fetch("https://api.github.com/user", {
      redirect: "error",
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "ZR-Portfolio",
        authorization: "Bearer " + tokens.access_token,
      },
    });
    if (!profile.ok || (await profile.json()).id !== owner) throw Error();
    result.append("Set-Cookie", await issue(env.PORTFOLIO_DB, true));
    result.set("Location", "/admin");
    return new Response(null, { status: 303, headers: result });
  } catch {
    return new Response(
      "Owner verification failed. Return to /admin and sign in with your portfolio GitHub account.",
      { status: 403, headers: result },
    );
  }
}
