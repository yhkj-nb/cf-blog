import { createFileRoute } from "@tanstack/react-router";

/**
 * Same-origin proxy for translate.js's public API.
 *
 * The upstream HTTPS endpoints (api.translate.zvo.cn) fail TLS handshakes on
 * modern runtimes, while the HTTP service works. A browser on an HTTPS site
 * cannot call plain HTTP directly, so the Worker forwards to HTTP here.
 * Only the handful of endpoints translate.js uses are allowed.
 */
const UPSTREAM = "http://api.translate.zvo.cn/";
const ALLOWED = new Set([
  "connectTest.json",
  "init.json",
  "language.json",
  "translate.json",
  "ip.json",
]);

export const Route = createFileRoute("/api/translate/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const url = new URL(request.url);
        const endpoint = url.pathname.replace(/^\/api\/translate\/?/, "");
        if (!ALLOWED.has(endpoint)) {
          return new Response("Not found", { status: 404 });
        }

        const headers = new Headers();
        const contentType = request.headers.get("content-type");
        if (contentType) headers.set("content-type", contentType);

        const upstream = await fetch(`${UPSTREAM}${endpoint}${url.search}`, {
          method: request.method,
          headers,
          body:
            request.method === "GET" || request.method === "HEAD"
              ? undefined
              : await request.arrayBuffer(),
        });

        const responseHeaders = new Headers();
        responseHeaders.set(
          "content-type",
          upstream.headers.get("content-type") ??
            "application/json; charset=utf-8",
        );
        responseHeaders.set("cache-control", "no-store");

        // translate.js matches connectTest's `info` against the host it probed.
        // The upstream returns an empty string; echo our own host so its speed
        // detection records this proxy as reachable.
        if (endpoint === "connectTest.json") {
          try {
            const payload = await upstream.json();
            if (payload && typeof payload === "object") {
              payload.info = `${url.origin}/api/translate/`;
              return new Response(JSON.stringify(payload), {
                status: upstream.status,
                headers: responseHeaders,
              });
            }
          } catch {
            // Fall through with the upstream body on a malformed response.
          }
        }

        return new Response(await upstream.arrayBuffer(), {
          status: upstream.status,
          headers: responseHeaders,
        });
      },
    },
  },
});
