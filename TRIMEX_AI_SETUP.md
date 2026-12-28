# Trimex AI setup and testing

The `/ai` public demo posts an image to `/api/ai/analyze`. The server forwards it to OpenAI's Responses API using a vision-capable model; the application does not retain public uploads. The request sets `store: false`; consult OpenAI's data handling terms for provider-side retention. Responses are general guidance and are not a diagnosis.

Before deployment, use an isolated Supabase test project. Apply and validate `supabase/ai_usage.sql` there first. Set these **server-side** environment variables for the deployed function:

- `OPENAI_API_KEY`: OpenAI API key with access and billing for the selected model.
- `SUPABASE_SERVICE_ROLE_KEY`: a secret (`sb_secret_...`) or legacy service-role key for the same Supabase project, never public or prefixed `NEXT_PUBLIC_`. Prefer the current secret-key format.
- `NEXT_PUBLIC_SUPABASE_URL`: that project's HTTPS URL.
- Optional `TRIMEX_AI_MODEL`: compatible vision model supporting Responses structured outputs; defaults to `gpt-5.4-mini`.

The function refuses analysis if keys or the shared budget are unavailable. The SQL budget limits the whole application to 10 analyses per minute and 100 per day in shared fixed windows across serverless instances, rather than per device or user. It is a request limit, not a monetary cap or per-user abuse defense: one visitor can exhaust it. Add a trusted gateway per-client rate limit and monitor API billing before broad public release. OpenAI API usage is billed separately.

The public demo accepts one JPEG, PNG or WebP up to 4 MB. Verify a real image analysis with configured credentials, invalid and oversized uploads, provider errors, budget exhaustion, public access, and camera input on an actual mobile device. The staged farmer workspace uses the same analysis service and includes text-only private history, pending installation and testing of `supabase/ai_history.sql`. Public analyses are not saved. Linking results to farm or crop records is not implemented.
