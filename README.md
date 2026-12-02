# STUDYFLOW AZ
React + TS + Vite + Tailwind + Supabase. **Status: ilkin nüvə (core).** Hələ qurulub/test edilməyib.
## Quraşdırma
1. supabase.com-da layihə yaradın → SQL Editor-da `supabase/schema.sql` işə salın.
2. Authentication → URL Configuration: Site URL-ə öz Vercel/localhost ünvanınızı əlavə edin.
3. `cp .env.example .env` → `VITE_SUPABASE_URL` və `VITE_SUPABASE_ANON_KEY` (yalnız anon açar!) yazın.
4. `npm install && npm run dev` (yoxlama: `npm run build`).
5. Loqo və PWA ikonları `public/` qovluğunda hazırdır (SVG mənbələr: `logo-horizontal.svg`, `logo-icon.svg`, `app-icon.svg`, `favicon.svg`).
## Vercel
Repo-nu Vercel-ə import edin, Framework: Vite, iki env dəyişənini əlavə edin, Deploy.
## Hazır olanlar
Auth, RLS-li sxem, Panel, Tapşırıqlar, Fənlər (redaktə + həftəlik hədəf), Cədvəl, Planlayıcı, Fokus, İmtahanlar, Təqvim, Günlük icmal, Ayarlar (tema), Bildirişlər, masaüstü sağ panel. Köhnə quraşdırma üçün `supabase/migrations/` qovluğundakı 002 və 003 faylları işə salın.
