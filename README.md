# Crystal People (Lite)

A working React + Supabase prototype for monthly employee performance reviews.

## Run locally

```bash
npm install
npm run dev
```

The app runs without Supabase credentials using demo data and browser storage.
With Supabase configured, reviews are read from and written to its `reviews` table.

## Supabase setup

1. Create a Supabase project.
2. Open the SQL editor and run `supabase-schema.sql`.
3. Create a `.env` file in the project root:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

For an existing project that already has the reviews table, run
`supabase/migrations/20261217174500_create_employees.sql` in the Supabase SQL Editor
to add the employee table and seed the current sample team. The app needs this table
before the login and Add Employee features can load.

Never put a Groq key or Supabase service-role key in the Vite `.env`; `VITE_`
variables are exposed to browser users.

## Secure AI setup

The “Draft with AI” action calls the `draft-feedback` Supabase Edge Function.
The function sends only the three scores to Groq and keeps the Groq key server-side.
The employee name is substituted into the generated draft in the browser, so it is
not sent to Groq.

1. Revoke any Groq key previously added to a frontend file and create a replacement.
2. In Supabase **Edge Functions → Secrets**, add `GROQ_API_KEY` with the replacement.
   Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.
3. Install/use the Supabase CLI, log in, link this project, then deploy:

   ```bash
   npx supabase login
   npx supabase link --project-ref your-project-ref
   npx supabase functions deploy draft-feedback
   ```

The SQL schema includes an IP-based 20-second AI drafting rate limit. The function
is publicly callable because the prototype uses hardcoded roles; use demo data only
until real authentication and stricter access policies are added.

## Roles

- **Manager:** select an employee, score three dimensions, draft or write feedback,
  and submit a monthly review.
- **Employee:** view the latest review and monthly timeline.

## Demo login

- **Manager:** `manager@crystalgroup.com` / `manager123`
- **Employee:** use `{first}.{last}@crystalgroup.com` / `employee123`
  (for example, `rohan.kapoor@crystalgroup.com`)
- New employees use the email entered by the manager and the same demo password,
  `employee123`.

These credentials and role checks are hardcoded in the browser to meet the
assignment's simple-login requirement. They are for demo use only, not production
authentication or access control. The prototype's Supabase policies also permit
public employee-list reads and inserts; do not use real employee data.
# Emp_Feedback
