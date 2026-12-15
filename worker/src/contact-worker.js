import { contact } from "./contact.js";
import { checkPost, corsHeaders, json } from "./http.js";

export { ContactLedger } from "./contact.js";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin);
    if (new URL(request.url).pathname !== "/contact") return json({ error: "Not found" }, 404, cors);
    const earlyResponse = checkPost(request, origin, cors);
    if (earlyResponse) return earlyResponse;

    try {
      const response = await contact(request, env, new URL(origin).hostname);
      return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
    } catch {
      return json({ error: "unavailable" }, 503, cors);
    }
  },
};
