## AI Categorization Function

Deploy:

`supabase functions deploy categorize-transaction`

## AI Copilot Chat Function

Deploy:

`supabase functions deploy finance-assistant`

Set secret (Groq API key from https://console.groq.com/keys):

`supabase secrets set GROQ_API_KEY=your_groq_api_key`

Optional local run:

`supabase functions serve categorize-transaction --env-file .env.local`
