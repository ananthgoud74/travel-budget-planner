# Wayfare: travel budget planner

Next.js app with Supabase (database + email/password auth), Google Maps Routes API, deployed on Vercel.

## Setup
1. **Supabase**: create a project, run `supabase/schema.sql` in the SQL editor. Copy the project URL and anon key.
2. **Google Cloud**: enable the **Routes API**, create an API key (restrict it to Routes API). It is only used on the server.
3. `cp .env.example .env.local`, fill in the three values, then `npm install && npm run dev`.

## Deploy to Vercel
Push to GitHub, import the repo in Vercel, add the same three environment variables, deploy.
In Supabase, set Authentication > URL Configuration > Site URL to your Vercel domain.

## Adjusting prices
All rates (INR) live in `lib/pricing.js`.
