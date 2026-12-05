// Supabase Edge Function: Optional AI Proxy (Groq + Google Gemini)
// Deploy only when needed; frontend falls back cleanly to Local Assistant if absent.
// NOTE: Public Supabase anon keys identify the project and do NOT protect against abuse.
// Cloud requests fail closed until enabled and the persistent Postgres budget admits them.

const ALLOWED_PROVIDERS = new Set(["groq", "gemini"]);
const MAX_PROMPT_CHARS = 1500;
const MAX_CONTEXT_CHARS = 3000;
const MAX_OUTPUT_TOKENS = 350;
const REQUEST_TIMEOUT_MS = 6000;
const MAX_BODY_BYTES = 16384;

async function readBody(req: Request): Promise<unknown> {
  if (!req.body) throw new Error("Missing body");
  const reader = req.body.getReader();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      (async () => {
        const chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > MAX_BODY_BYTES) throw new Error("Body too large");
          chunks.push(value);
        }
        const bytes = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
        return JSON.parse(new TextDecoder().decode(bytes));
      })(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Body timeout")), 2000); }),
    ]);
  } finally {
    clearTimeout(timer);
    await reader.cancel().catch(() => {});
  }
}

async function reserveBudget(): Promise<boolean> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Budget unavailable");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1000);
  try {
    const res = await fetch(url.replace(/\/+$/, "") + "/rest/v1/rpc/consume_ai_budget", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: "{}", signal: controller.signal,
    });
    if (!res.ok) throw new Error("Budget unavailable");
    return (await res.json()) === true;
  } finally { clearTimeout(timer); }
}

// Best-effort per-isolate sliding-window rate limiter (complementary to platform quotas)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const ipHits = new Map<string, number[]>();

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  for (const [key, hits] of ipHits) {
    if (!hits.length || now - hits[hits.length - 1] >= RATE_WINDOW_MS) ipHits.delete(key);
  }
  if (!ipHits.has(clientKey) && ipHits.size >= 1000) return false;
  const timestamps = (ipHits.get(clientKey) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    ipHits.set(clientKey, timestamps);
    return false;
  }
  timestamps.push(now);
  ipHits.set(clientKey, timestamps);
  return true;
}

function buildSystemInstruction(contextObj: unknown): string {
  let contextJson = "{}";
  try {
    contextJson = JSON.stringify(contextObj ?? {}).slice(0, MAX_CONTEXT_CHARS);
  } catch {
    contextJson = "{}";
  }
  return [
    "You are Bloom AI, a concise, accurate hackathon copilot.",
    "Answer based on the provided application context when relevant.",
    "Do not invent metrics that are absent from the context.",
    "Keep replies concise (under 120 words).",
    `Application Context: ${contextJson}`,
  ].join("\n");
}

async function callGroq(prompt: string, systemPrompt: string): Promise<string> {
  const apiKey = Deno.env.get("GROQ_API_KEY");
  const model = (Deno.env.get("GROQ_MODEL") || "").trim();
  if (!apiKey) throw new Error("GROQ_API_KEY not configured");
  if (!/^[a-zA-Z0-9._/-]+$/.test(model)) throw new Error("GROQ_MODEL not configured or invalid");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0.4,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("Invalid Groq response shape");
    }
    return reply.trim();
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(prompt: string, systemPrompt: string): Promise<string> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  // Model availability changes; select a tested model at deployment time.
  const modelId = (Deno.env.get("GEMINI_MODEL") || "").trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured");
  if (!/^[a-zA-Z0-9._-]+$/.test(modelId)) throw new Error("GEMINI_MODEL not configured or invalid");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.4,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("Invalid Gemini response shape");
    }
    return reply.trim();
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(clientIp)) {
    return jsonResponse(
      {
        error: "Rate limit exceeded. Try again shortly.",
        reply: "Rate limit reached on proxy. Falling back to local insights is recommended.",
        source: "local",
      },
      429
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await readBody(req) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid, oversized or incomplete JSON request body." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ error: "Request body must be a JSON object." }, 400);
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const provider = typeof body.provider === "string" ? body.provider.trim().toLowerCase() : "groq";

  if (!prompt || prompt.length > MAX_PROMPT_CHARS) {
    return jsonResponse(
      { error: `Prompt must be a non-empty string up to ${MAX_PROMPT_CHARS} characters.` },
      400
    );
  }

  if (!ALLOWED_PROVIDERS.has(provider)) {
    return jsonResponse({ error: "Unsupported provider. Allowed: groq, gemini." }, 400);
  }

  const systemPrompt = buildSystemInstruction(body.context);

  // Public keys identify this project, not individual people. The global budget is mandatory.
  if (Deno.env.get("AI_ENABLED") !== "true") {
    return jsonResponse({ error: "Cloud AI disabled.", source: "local" }, 503);
  }
  const publicKey = Deno.env.get("AI_PUBLIC_KEY");
  if (!publicKey || req.headers.get("apikey") !== publicKey) {
    return jsonResponse({ error: "Invalid project key.", source: "local" }, 401);
  }
  try {
    if (!(await reserveBudget())) {
      return jsonResponse({ error: "AI usage budget reached or disabled.", source: "local" }, 429);
    }
  } catch {
    return jsonResponse({ error: "AI usage controls unavailable.", source: "local" }, 503);
  }

  try {
    const reply =
      provider === "gemini"
        ? await callGemini(prompt, systemPrompt)
        : await callGroq(prompt, systemPrompt);

    return jsonResponse({ reply, source: provider }, 200);
  } catch {
    return jsonResponse(
      {
        error: "Upstream AI provider unavailable.",
        source: "local",
      },
      502
    );
  }
});
