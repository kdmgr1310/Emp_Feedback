# Crystal People (Lite) - Technical Document

## Architecture

The prototype is a Vite React TypeScript single-page application. Its login checks
hardcoded demo credentials in the browser, as permitted by the assignment; each
employee account is mapped to that employee's timeline. This is not secure
authentication, and the credentials are visible to users. Reviews are stored in
Supabase when credentials are configured. Without credentials, the app seeds demo
reviews and persists new submissions to browser local storage so the prototype
remains usable. When Supabase is configured, read/write failures are surfaced
rather than silently falling back to local storage.

## Data model

The `employees` table stores a stable ID, name, job title, and demo-login email.
The `reviews` table has a UUID primary key, `employee_id`, one integer score for
each dimension (1-5), a comment, and `created_at`. The Supabase setup script adds
constraints and a review-history index. Managers can add team members; their
records are saved in Supabase when configured, and the added email is used by the
prototype login.

## AI choice

The AI feature drafts constructive manager feedback from the three scores, helping
managers write balanced, actionable feedback. A Supabase Edge Function calls Groq's
free OpenAI-compatible API; the API key stays in server-side function secrets, and
employee names are not sent. The function validates scores and rate-limits requests.
If Supabase is not configured, a local rule-based draft keeps demo mode usable.

## Why this approach

It keeps the prototype fast and easy to host while preserving meaningful business
value: managers get a useful first draft, and employees see a clear score timeline.
With more time, I would add real role authentication, user-specific Supabase RLS,
stronger function authorization and abuse controls, aggregate team insights,
review editing, and AI quality controls such as regeneration and user-visible
prompt context.
