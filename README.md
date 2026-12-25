# AutoLine – sajt za polovne automobile

- `site/` – sajt (početna, stranice vozila, O nama, `vozilo.html` za vozila iz administracije)
- `studio/` – Sanity Studio, administracija za dodavanje vozila (`/studio` na sajtu)
- `build.mjs` – Vercel build: sajt + Studio u `dist/`

## Podešavanja na Vercelu (Environment Variables)
- `SANITY_STUDIO_PROJECT_ID` – ID Sanity projekta
- `SANITY_STUDIO_DATASET` – `production`

## Dodavanje vozila
Otvori `https://<tvoj-sajt>/studio`, prijavi se, izaberi „Vozila u ponudi“ → „+“ (novo), popuni polja, dodaj slike i klikni **Publish**. Vozilo se na sajtu pojavljuje za oko minut.
Kad se auto proda, uključi „Prodato“ i klikni **Publish**.
