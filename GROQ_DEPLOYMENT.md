# Groq AI Integration Deployment Steps

## Prerequisites
- Supabase CLI installed: `npm install -g supabase`
- GROQ_API_KEY already stored in Supabase Edge Function Secrets ✅
- Supabase project URL and publishable key configured in `js/config.js` ✅

---

## Step 1: Deploy SQL Budget Controls

Run this in your **Supabase SQL Editor**:

```sql
-- Copy and paste the entire contents of supabase/ai-budget.sql
-- This creates the usage budget table and consume function
```

Or upload the file directly:
1. Open Supabase Dashboard → SQL Editor
2. Click "New query"
3. Paste contents of `supabase/ai-budget.sql`
4. Click "Run"

---

## Step 2: Configure Edge Function Environment Variables

In **Supabase Dashboard → Edge Functions → Secrets**, verify/set these:

### Required Secrets (Must Set)
```
AI_ENABLED=true
AI_PUBLIC_KEY=sb_publishable_Xzeh0VkMhML8QYtu5KV4iw_6J2PwxY-
GROQ_API_KEY=[your key - already set ✅]
GROQ_MODEL=llama-3.1-8b-instant
```

### Model Options (Choose one)
Recommended fast models from Groq:
- `llama-3.1-8b-instant` (fastest, recommended)
- `llama-3.3-70b-versatile` (more capable)
- `mixtral-8x7b-32768` (long context)

Check current available models at: https://console.groq.com/docs/models

### Optional (If using Gemini later)
```
GEMINI_API_KEY=[your key]
GEMINI_MODEL=gemini-1.5-flash
```

---

## Step 3: Deploy Edge Function

From your project root directory:

```bash
# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref fvfzsgzijyczctkhowth

# Deploy the ai-proxy function
supabase functions deploy ai-proxy --no-verify-jwt

# Verify deployment
supabase functions list
```

**Note**: `--no-verify-jwt` is required because we're using public publishable keys without user login.

---

## Step 4: Enable and Configure Budget

In **Supabase SQL Editor**, run:

```sql
-- Enable cloud AI with reasonable limits
UPDATE public.ai_budget
SET 
  enabled = true,
  minute_limit = 10,   -- 10 requests per minute
  daily_limit = 100,   -- 100 requests per day
  minute_used = 0,
  day_used = 0,
  minute_start = now(),
  day_start = (now() at time zone 'UTC')::date
WHERE id = true;

-- Verify budget is configured
SELECT * FROM public.ai_budget;
```

Expected output:
```
id | enabled | minute_limit | daily_limit | minute_used | day_used
---+---------+--------------+-------------+-------------+---------
t  | true    | 10           | 100         | 0           | 0
```

---

## Step 5: Test Groq Integration

### A. Test from Terminal (curl)

```bash
curl -X POST "https://fvfzsgzijyczctkhowth.supabase.co/functions/v1/ai-proxy" \
  -H "apikey: sb_publishable_Xzeh0VkMhML8QYtu5KV4iw_6J2PwxY-" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Summarize application metrics",
    "provider": "groq",
    "context": {"totalRecords": 6, "avgScore": 92.1}
  }'
```

Expected response:
```json
{
  "reply": "Your application has 6 records with an average score of 92.1%...",
  "source": "groq"
}
```

### B. Test from Browser Console

Open your application in browser, then in DevTools console:

```javascript
// Test Groq AI
AppEngine.askAI('Explain what this application does', 'groq').then(response => {
  console.log('Reply:', response.reply);
  console.log('Source:', response.source);
  console.log('Fallback used:', response.fallbackUsed);
});
```

Expected output:
```
Reply: "This is a hackathon boilerplate application that provides..."
Source: "groq"
Fallback used: false
```

### C. Test via UI

1. Open application in browser
2. Click the Bloom mascot (floating SVG character)
3. Chat drawer should open
4. Type: "What are my top performing items?"
5. Click Send or press Enter
6. Response should show:
   - **Source badge**: "Groq" (not "Local Assistant")
   - Actual AI-generated response about your data
   - Smooth streaming appearance

---

## Step 6: Verify Budget Enforcement

In Supabase SQL Editor:

```sql
-- Check current usage
SELECT minute_used, day_used, minute_limit, daily_limit
FROM public.ai_budget
WHERE id = true;
```

After making several requests, you should see `minute_used` and `day_used` incrementing.

To test rate limiting:
```sql
-- Temporarily set low limit
UPDATE public.ai_budget
SET minute_limit = 2
WHERE id = true;
```

Make 3+ quick requests in browser. The 3rd should fail with "budget reached" and fall back to Local Assistant automatically.

Reset limits:
```sql
UPDATE public.ai_budget
SET minute_limit = 10
WHERE id = true;
```

---

## Verification Checklist

- [ ] SQL budget table created successfully
- [ ] Edge Function secrets configured (AI_ENABLED, AI_PUBLIC_KEY, GROQ_API_KEY, GROQ_MODEL)
- [ ] Edge Function deployed to Supabase
- [ ] Budget enabled in database
- [ ] curl test returns actual Groq response
- [ ] Browser console test works
- [ ] Mascot chat drawer shows "Groq" source badge
- [ ] Responses are contextual and AI-generated (not hardcoded)
- [ ] Budget limits are enforced (manual SQL check)
- [ ] Local fallback works when Groq is unavailable
- [ ] No GROQ_API_KEY visible in browser DevTools Network tab
- [ ] No login required for users

---

## Troubleshooting

### "AI usage controls unavailable" error
- Check Edge Function secrets include SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
- These should be auto-populated by Supabase, verify in Function logs

### "Invalid project key" error
- Ensure AI_PUBLIC_KEY matches the publishable key in js/config.js
- Both should be: `sb_publishable_Xzeh0VkMhML8QYtu5KV4iw_6J2PwxY-`

### "GROQ_MODEL not configured or invalid" error
- Set GROQ_MODEL in Edge Function secrets
- Use valid model name from Groq docs: `llama-3.1-8b-instant`

### Always falls back to Local Assistant
- Check `AI_ENABLED=true` in Edge Function secrets
- Verify budget is enabled: `SELECT enabled FROM public.ai_budget;`
- Check Edge Function logs in Supabase Dashboard
- Verify GROQ_API_KEY is valid in Groq console

### CORS errors
- Edge Function already includes proper CORS headers
- If issue persists, verify deployment succeeded

### Response is empty or error
- Check Groq API status: https://status.groq.com/
- Verify model name is correct and available to your account
- Check Edge Function logs for detailed error messages

---

## Production Checklist

Before public deployment:

- [ ] Set appropriate daily_limit (100-1000 depending on expected usage)
- [ ] Set minute_limit to prevent burst abuse (10-30)
- [ ] Monitor usage in SQL: `SELECT * FROM public.ai_budget;`
- [ ] Set up Groq account spending limits
- [ ] Consider adding user-specific rate limiting (requires auth)
- [ ] Enable Supabase Edge Function logging/monitoring
- [ ] Test fallback behavior (disable AI temporarily)
- [ ] Verify no secrets exposed in browser

---

## Post-Deployment

Frontend changes are already committed to `main`:
- `js/config.js` updated with Supabase URL and publishable key
- Default provider changed from 'local' to 'groq'
- No changes to UI, mascot, or conversation history logic

Users will now get real AI responses by default, with automatic fallback to Local Assistant if:
- Groq API is unavailable
- Budget limits reached
- Network issues
- Edge Function errors

The mascot chat drawer will show the source badge ("Groq" or "Local Assistant") so you can verify which is responding.

---

## Quick Deploy Commands

```bash
# One-time setup
supabase login
supabase link --project-ref fvfzsgzijyczctkhowth

# Deploy function
supabase functions deploy ai-proxy --no-verify-jwt

# Check status
supabase functions list

# View logs (real-time)
supabase functions serve ai-proxy --no-verify-jwt
```

---

## Model Performance Comparison

| Model | Speed | Quality | Context | Recommended Use |
|-------|-------|---------|---------|-----------------|
| llama-3.1-8b-instant | ⚡⚡⚡ | ⭐⭐⭐ | 8K | Demo, chat, quick responses |
| llama-3.3-70b-versatile | ⚡⚡ | ⭐⭐⭐⭐⭐ | 32K | Production, detailed analysis |
| mixtral-8x7b-32768 | ⚡⚡ | ⭐⭐⭐⭐ | 32K | Long conversations, context-heavy |

For this hackathon boilerplate: **`llama-3.1-8b-instant`** is recommended for blazing fast responses.

---

## Security Notes

✅ **Safe to commit**:
- Supabase project URL (public)
- Publishable key (public, non-sensitive)
- Edge Function code (no secrets)

❌ **Never commit**:
- GROQ_API_KEY (stored in Supabase secrets only)
- SUPABASE_SERVICE_ROLE_KEY (auto-managed by Supabase)
- .env files with secrets

The current implementation is secure:
- API keys stay server-side in Edge Function environment
- Frontend only sends requests to your Supabase proxy
- Budget limits prevent abuse
- No user authentication required (public demo use)
- Rate limiting per IP address

For production with sensitive data, consider:
- Enabling Supabase Auth
- Adding RLS policies
- User-specific rate limits
- More restrictive daily caps
