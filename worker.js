/**
 * ============================================================================
 * संस्कृतपथः (SanskritPath) — Secure Cloudflare Worker Proxy for Gemini API
 * ============================================================================
 * এই Worker-টি আপনার GitHub Pages (index.html) এবং Google Gemini API-এর মাঝে
 * নিরাপদ সেতু (Proxy) হিসেবে কাজ করে, যাতে আপনার GEMINI_API_KEY কখনোই
 * ব্রাউজার বা GitHub কোডে প্রকাশ না পায়।
 *
 * ডিপ্লয়মেন্ট ধাপ (২ মিনিট):
 * 1. https://dash.cloudflare.com -> Workers & Pages -> Create -> Create Worker
 * 2. নাম দিন: sanskritpath-ai-proxy -> Deploy -> Edit code
 * 3. এই সম্পূর্ণ কোডটি পেস্ট করে Deploy চাপুন।
 * 4. Settings -> Variables and Secrets -> Add -> Secret:
 *      Variable name: GEMINI_API_KEY
 *      Value: আপনার আসল Gemini API Key
 * 5. প্রোডাকশনে নিচে ALLOWED_ORIGINS-এ আপনার GitHub Pages URL বসিয়ে দিন।
 */

// অনুমোদিত ডোমেইনের তালিকা (টেস্টিং-এর জন্য "*" রাখা হয়েছে; লাইভ হলে নিজের URL দিন)
const ALLOWED_ORIGINS = [
  "*",
  // "https://your-username.github.io",
  // "http://localhost:5500"
];

// কেবল এই দুটি নিরাপদ মডেলই ব্যবহারের অনুমতি থাকবে
const ALLOWED_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-flash-preview-tts",
]);

// অতিরিক্ত বড় রিকোয়েস্ট আটকাতে সর্বোচ্চ পেলোড সাইজ (24 KB)
const MAX_PAYLOAD_BYTES = 24 * 1024;

/**
 * CORS হেডার তৈরি করার হেল্পার ফাংশন
 */
function buildCorsHeaders(request) {
  const origin = request.headers.get("Origin") || "*";
  const allowAny = ALLOWED_ORIGINS.includes("*");
  const isAllowed = allowAny || ALLOWED_ORIGINS.includes(origin);

  return {
    "Access-Control-Allow-Origin": allowAny ? "*" : isAllowed ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

/**
 * JSON রেসপন্স পাঠানোর হেল্পার
 */
function jsonResponse(body, status, corsHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request);

    // ১. ব্রাউজারের CORS Preflight (OPTIONS) রিকোয়েস্ট হ্যান্ডেল করা
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // ২. হেলথ-চেক (GET): ব্রাউজারে Worker URL খুললেই স্ট্যাটাস দেখা যাবে
    if (request.method === "GET") {
      return jsonResponse(
        {
          status: "ok",
          service: "SanskritPath Gemini AI Proxy",
          keyConfigured: Boolean(env && env.GEMINI_API_KEY),
          supportedModels: Array.from(ALLOWED_MODELS),
          timestamp: new Date().toISOString(),
        },
        200,
        corsHeaders
      );
    }

    // ৩. কেবল POST রিকোয়েস্ট অনুমোদন করা
    if (request.method !== "POST") {
      return jsonResponse(
        { error: "Method Not Allowed. Please use POST." },
        405,
        corsHeaders
      );
    }

    // ৪. অরিজিন যাচাই (যদি "*" সরিয়ে নির্দিষ্ট ডোমেইন দেওয়া থাকে)
    if (!ALLOWED_ORIGINS.includes("*")) {
      const origin = request.headers.get("Origin") || "";
      if (!ALLOWED_ORIGINS.includes(origin)) {
        return jsonResponse(
          { error: "Forbidden origin." },
          403,
          corsHeaders
        );
      }
    }

    // ৫. সার্ভার এনভায়রনমেন্টে GEMINI_API_KEY সেট আছে কি না যাচাই
    if (!env || !env.GEMINI_API_KEY) {
      return jsonResponse(
        {
          error:
            "Worker-এ GEMINI_API_KEY সেট করা নেই। Cloudflare Dashboard -> Settings -> Variables and Secrets-এ Secret হিসেবে GEMINI_API_KEY যোগ করুন।",
        },
        500,
        corsHeaders
      );
    }

    try {
      // ৬. রিকোয়েস্ট বডি পড়া ও সাইজ যাচাই
      const rawBody = await request.text();
      if (rawBody.length > MAX_PAYLOAD_BYTES) {
        return jsonResponse(
          { error: "Payload too large. অনুগ্রহ করে সংক্ষিপ্ত প্রশ্ন লিখুন।" },
          413,
          corsHeaders
        );
      }

      let parsed;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return jsonResponse({ error: "Invalid JSON body." }, 400, corsHeaders);
      }

      const { model = "gemini-2.5-flash", payload } = parsed;

      if (!ALLOWED_MODELS.has(model)) {
        return jsonResponse(
          { error: `Unsupported model: ${model}` },
          400,
          corsHeaders
        );
      }

      if (!payload || typeof payload !== "object" || !Array.isArray(payload.contents)) {
        return jsonResponse(
          { error: "Missing or invalid Gemini 'payload.contents'." },
          400,
          corsHeaders
        );
      }

      // ৭. Google Gemini API-তে নিরাপদে রিকোয়েস্ট ফরওয়ার্ড করা
      const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

      const upstreamResp = await fetch(geminiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const upstreamText = await upstreamResp.text();

      return new Response(upstreamText, {
        status: upstreamResp.status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json; charset=utf-8",
        },
      });
    } catch (err) {
      return jsonResponse(
        {
          error: "Proxy internal error.",
          details: err instanceof Error ? err.message : String(err),
        },
        500,
        corsHeaders
      );
    }
  },
};
