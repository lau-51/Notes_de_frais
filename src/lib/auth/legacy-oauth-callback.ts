import type { BetterAuthPlugin } from "better-auth";

/**
 * Keeps the pre-1.7 OAuth callback URL for the broker providers.
 *
 * Better Auth 1.7 folded `genericOAuth` providers into the core social flow,
 * moving their callback from `/api/auth/oauth2/callback/<id>` to
 * `/api/auth/callback/<id>`. The auth broker only allows redirect URIs on the
 * legacy path (e.g. `https://*.grok-sandbox.com/api/auth/oauth2/callback/*`),
 * so this plugin:
 *  1. sets `callbackPath` on the listed providers, so the `redirect_uri` sent to
 *     the broker (and reused for the token exchange) stays on the legacy path;
 *  2. rewrites incoming `/oauth2/callback/<id>` requests to the core
 *     `/callback/<id>` endpoint.
 *
 * MUST be registered after `genericOAuth` (its init populates the providers).
 */
export function legacyOAuthCallback(providerIds: readonly string[]): BetterAuthPlugin {
  const ids = new Set(providerIds);
  return {
    id: "legacy-oauth2-callback",
    init(ctx) {
      for (const provider of ctx.socialProviders as Array<{ id: string; callbackPath?: string }>) {
        if (ids.has(provider.id)) provider.callbackPath = `/oauth2/callback/${provider.id}`;
      }
    },
    async onRequest(request) {
      const url = new URL(request.url);
      const match = url.pathname.match(/^(.*)\/oauth2\/callback\/([^/]+)\/?$/);
      if (!match || !ids.has(decodeURIComponent(match[2]))) return;
      url.pathname = `${match[1]}/callback/${match[2]}`;
      return { request: new Request(url, request) };
    },
  };
}
