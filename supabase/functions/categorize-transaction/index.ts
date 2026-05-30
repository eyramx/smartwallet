// @ts-nocheck
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type CategoryInput = {
  id: string;
  name: string;
  type?: string;
};

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

const GROQ_MODELS = [
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
  "mixtral-8x7b-32768",
];

function summarizeGroqErrorBody(bodyText: string): string {
  try {
    const j = JSON.parse(bodyText);
    const msg = j?.error?.message ?? j?.message;
    if (msg) return String(msg).slice(0, 500);
  } catch {
    /* ignore */
  }
  return bodyText.slice(0, 600);
}

async function groqChat(
  groqKey: string,
  model: string,
  messages: { role: string; content: string }[],
  temperature: number,
  max_tokens: number,
): Promise<{ reply: string; httpStatus: number; rawDetail?: string }> {
  const res = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${groqKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens,
    }),
  });

  const bodyText = await res.text();
  if (!res.ok) {
    return {
      reply: "",
      httpStatus: res.status,
      rawDetail: summarizeGroqErrorBody(bodyText),
    };
  }

  let data;
  try {
    data = JSON.parse(bodyText);
  } catch {
    return { reply: "", httpStatus: res.status, rawDetail: bodyText.slice(0, 800) };
  }

  const reply = String(data?.choices?.[0]?.message?.content ?? "").trim();
  if (!reply) {
    return {
      reply: "",
      httpStatus: res.status,
      rawDetail: bodyText.slice(0, 500),
    };
  }

  return { reply, httpStatus: res.status };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { description, categories } = (await req.json()) as {
      description?: string;
      categories?: CategoryInput[];
    };

    if (!description || !Array.isArray(categories) || categories.length === 0) {
      return new Response(
        JSON.stringify({ error: "description and categories are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const groqKey = Deno.env.get("GROQ_API_KEY")?.trim();
    if (!groqKey) {
      return new Response(
        JSON.stringify({ error: "GROQ_API_KEY is not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const userPrompt = `You classify transaction descriptions into one category.
Return strict JSON only in this shape:
{"category":"<one category name>", "confidence":0.0-1.0, "reason":"short reason"}

Description:
${description}

Available categories:
${categories.map((c) => `- ${c.name}${c.type ? ` (${c.type})` : ""}`).join("\n")}

Rules:
- Pick exactly one category from the list above.
- Confidence must be between 0 and 1.
- Keep reason under 12 words.
- Return JSON only, no markdown.`;

    const attemptNotes = [];
    let outputText = "";

    for (const model of GROQ_MODELS) {
      const result = await groqChat(
        groqKey,
        model,
        [
          {
            role: "system",
            content:
              "You output only valid JSON objects for categorization. No markdown fences.",
          },
          { role: "user", content: userPrompt },
        ],
        0.2,
        256,
      );

      if (result.reply) {
        outputText = result.reply;
        break;
      }
      attemptNotes.push(
        `${model}: HTTP ${result.httpStatus} ${result.rawDetail ?? "no detail"}`,
      );
    }

    if (!outputText) {
      return new Response(
        JSON.stringify({
          error: "Groq request failed",
          detail: attemptNotes.join(" | ").slice(0, 1200),
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    let parsed = {};
    try {
      parsed = JSON.parse(outputText);
    } catch {
      const firstJson = outputText.match(/\{[\s\S]*\}/)?.[0];
      if (firstJson) {
        parsed = JSON.parse(firstJson);
      }
    }

    const categoryName = categories.find(
      (c) => c.name.toLowerCase() === String(parsed.category ?? "").toLowerCase(),
    )?.name;

    if (!categoryName) {
      return new Response(
        JSON.stringify({ error: "Model returned unknown category" }),
        {
          status: 422,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const confidence = Math.min(
      1,
      Math.max(0, Number(parsed.confidence ?? 0.65)),
    );

    return new Response(
      JSON.stringify({
        category: categoryName,
        confidence,
        reason: String(parsed.reason ?? "AI matched description to category"),
        matchedKeywords: [],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Unhandled function error", detail: String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
