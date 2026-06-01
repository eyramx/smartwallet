// @ts-nocheck
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

/** Fast/cheap model first — avoids brittle IDs on some Groq accounts */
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
    const { message, context, history } = await req.json();
    if (!message || !context) {
      return new Response(JSON.stringify({ error: "message and context required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const groqKey = Deno.env.get("GROQ_API_KEY")?.trim();
    if (!groqKey) {
      return new Response(JSON.stringify({ error: "GROQ_API_KEY is not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are a concise personal finance copilot for FinWise.
Use ONLY the JSON under "Context JSON" in the user message. Do not invent bank balances or external accounts.

How to read the context:
- scopeNote explains limits of the data (app-logged only).
- totalsLifetime, totalsLast7Days, totalsLast30Days: each has income, expense, and net (net = income minus expense).
- budgetsSummary.count / budgetsSummary.items: rows are real budgets with limitAmount, spentSoFar, remainingBudget, percentUsed, period. If count is 0, say clearly that no budgets are set up yet in the Budgets section—inferred spending still comes from totals and categories.
- goalsSummary: savings goals with progressPercent and remainingToSave.
- recurringActive: repeating income/expense rules.
- categoriesCatalog: user's categories.
- transactionsSummary: counts (total, last 7/30 days), oldest/newest logged dates, average expense/income in last 30 days, largestExpensesLast30Days / largestIncomeLast30Days (specific big line items).
- recentTransactionsGlobalNewestFirst: up to 40 most recent transactions overall (newest dated first).
- transactionsLoggedInLast30DaysNewestFirst: entries dated within the last ~30 days only (newest first).

When quoting money, use currencySymbol from context; amounts are in currencyCode (ISO 4217).
Keep replies under 180 words.`;

    const userPrompt = `Context JSON:
${JSON.stringify(context)}

Recent chat history:
${JSON.stringify(history ?? [])}

User message:
${message}`;

    const attemptNotes = [];

    for (const model of GROQ_MODELS) {
      const result = await groqChat(groqKey, model, [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ], 0.3, 768);

      if (result.reply) {
        return new Response(JSON.stringify({ reply: result.reply }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      attemptNotes.push(
        `${model}: HTTP ${result.httpStatus} ${result.rawDetail ?? "no detail"}`,
      );
    }

    return new Response(
      JSON.stringify({
        error: "Groq request failed after retries",
        detail: attemptNotes.join(" | ").slice(0, 1200),
      }),
      {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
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
