# Glamour Ready — makeup booking site

Phone-first booking site for makeup & hair, built with Next.js for Vercel.

- **Public site** (`/`): hero, photo gallery, prices, 4-step booking (service → date → time → details + 10,000₮ deposit screenshot).
- **Admin** (`/admin`): see/confirm/cancel bookings and payment screenshots, block days or time ranges, upload gallery photos, edit prices/durations/working hours/bank info.

Booking rules (all editable in Admin → Тохиргоо):
- Full set = 90 min, makeup only = 60 min
- 30 min gap is automatically kept after every appointment
- Customers can't book less than 2 hours ahead, or more than 60 days ahead
- Pending bookings already hold the time slot, so nobody can double-book it

## Deploy to Vercel (about 10 minutes)

1. **Put the code on GitHub.** Create a new repo (e.g. `glamour-ready`) and upload these files (unzipped).
2. **Import it in Vercel.** vercel.com → Add New → Project → pick the repo → Deploy. (The first deploy may show errors until the next steps are done. That's expected.)
3. **Add photo storage.** Project → Storage → Create → **Blob** → connect to the project.
4. **Add the database.** Project → Storage → Marketplace → **Upstash for Redis** (free plan) → connect to the project.
5. **Set your admin password.** Project → Settings → Environment Variables → add `ADMIN_PASSWORD` = a strong password.
6. **Redeploy.** Deployments → ⋯ → Redeploy.
7. Open `your-site.vercel.app/admin`, log in, and:
   - **Тохиргоо**: put your real bank account (Дансны мэдээлэл), check hours and prices, then press Хадгалах
   - **Зургууд**: upload your makeup photos; tap "★ Нүүрэнд" on the one you want as the big hero photo

Save `/admin` to your phone's home screen (Share → Add to Home Screen) to use it like an app.

## Run locally (optional)

```bash
npm install
cp .env.example .env.local   # fill in values from Vercel (or run: vercel env pull)
npm run dev
```

## Notes
- Payment screenshots are stored in Vercel Blob under random, unguessable URLs that are only shown in the admin page.
- Photos are shrunk on the phone before upload, so big iPhone photos are fine.
- To take a booking by phone/Instagram, block that time in **Цаг хаах** so the website doesn't offer it.
