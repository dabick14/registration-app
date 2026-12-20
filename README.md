# Registration app

Mobile-first form for volunteers to register people (name, phone, contact person, disability, workplace, residence, photos). Admins can search records, view photos and download a CSV.

Stack: Next.js, Supabase (Postgres + private photo storage), hosted on Vercel.

## How it works
- Volunteers sign in with their name and the shared **volunteer PIN**, then fill the form. Photos are shrunk on the phone before upload.
- The admin signs in with the **admin PIN** and lands on `/records` (search, photos, CSV download).
- All database and storage access happens on the server with the Supabase service role key. The table has row level security on and no public policies, and the photo bucket is private (admins get 1-hour signed links).
- **Handing things out:** on `/records`, open **Items to give out** and add what you're distributing (e.g. "Food pack"). Each record then shows a tick box per item; ticking it saves who gave it and when. Use the filter next to search to list everyone **not yet given** an item. The CSV gets a "Given: …" column per item with the date. Removing an item hides it but keeps past ticks.
- Phone numbers must be valid Ghana numbers (`024 412 3456` or `+233 24 412 3456`). They are saved as `0244123456`.

## Deploy

### 1. Supabase
1. Create a project at https://supabase.com (free tier is fine).
2. Open **SQL Editor -> New query**, paste the contents of `supabase/schema.sql`, click **Run**. This creates the `registrations`, `items` and `deliveries` tables and the private `photos` bucket. (Already set up before items were added? Run just `supabase/migrations/20261220093326_items.sql`.)
3. Open **Project Settings -> API** and copy the **Project URL** and the **service_role** key. Keep the service_role key secret.

### 2. Vercel
1. In your personal Vercel account: **Add New -> Project -> Import** this GitHub repo. Framework preset: Next.js (auto-detected).
2. Before deploying, add these **Environment Variables**:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL from step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key from step 1 |
   | `VOLUNTEER_PIN` | PIN you give to volunteers |
   | `ADMIN_PIN` | A different PIN only you/admins know |
   | `SESSION_SECRET` | Long random string, e.g. output of `openssl rand -hex 32` |

3. Click **Deploy**. Share the resulting URL with volunteers.

To change a PIN later: edit the variable in Vercel (Settings -> Environment Variables) and redeploy.

## Local development
```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```

## Notes
- This holds sensitive personal data. Use strong PINs, don't share the admin PIN, and don't post the service_role key anywhere.
- To fix or delete a wrong entry, use the Supabase dashboard (**Table Editor -> registrations**).
- Photos are limited to 5 per person; the CSV lists the photo count, not the images.
tick tick functionality 
