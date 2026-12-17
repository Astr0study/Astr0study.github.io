# abnmarty.me

Osobní web **@abnmarty** v terminálovém stylu. Běží na adrese [abnmarty.me](https://abnmarty.me).

Postavený na Vite, React, TypeScript a Tailwind CSS.

## Spuštění na počítači

Potřebuješ [Node.js](https://nodejs.org) (verze 20 nebo novější).

```bash
npm install      # jednou, nainstaluje balíčky
npm run dev      # spustí web na http://localhost:8080
```

Změny v kódu se v prohlížeči projeví hned.

## Nasazení

Web se nasazuje **automaticky**. Stačí commitnout a pushnout do větve `master`:

```bash
git push
```

GitHub Actions (`.github/workflows/deploy.yml`) web sestaví a za minutu nebo dvě je nová verze venku. Průběh je vidět na GitHubu v záložce **Actions**.

Záložní ruční cesta je `npm run deploy`, která web sestaví a nahraje do větve `gh-pages`. Funguje jen tehdy, když je v nastavení GitHub Pages jako zdroj zvolená větev `gh-pages`.

## Další příkazy

| Příkaz | Co dělá |
| --- | --- |
| `npm run build` | Sestaví web do složky `dist/` |
| `npm run preview` | Ukáže sestavenou verzi z `dist/` |
| `npm run lint` | Zkontroluje kód |
| `npm test` | Spustí testy |

## Kde co je

```
public/
  CNAME              doména abnmarty.me (nemazat)
  profile.JPEG       profilová fotka
  gallery/           fotky do galerie + manifest.json se seznamem souborů
src/
  App.tsx            horní lišta (status, čas, verze) a pozadí s emoji
  pages/Index.tsx    hlavní stránka, skládá jednotlivé sekce
  components/
    IntroSection.tsx     nadpis a psaný úvodní text
    GallerySection.tsx   galerie s náhodným výběrem a shuffle („přetáčení kazety“)
    GalleryViewer.tsx    prohlížeč přes celou obrazovku (swipe, zoom, náhledy, odkaz)
    SkillsSection.tsx    lišty se skills
    VideoSection.tsx     poslední YouTube video
    SystemStatusLine.tsx řádek „system status“ nad patičkou
    ui/                  základní komponenty (dialog, tooltip)
  index.css          barvy, animace a efekty
```

## Časté úpravy

- **Nové fotky do galerie:** nahraj je do `public/gallery/` a dopiš jejich názvy do `public/gallery/manifest.json`.
- **Popisek k fotce:** v `manifest.json` místo `"12.webp"` napiš `{ "file": "12.webp", "caption": "krátký popisek" }`. Popisek se ukáže v prohlížeči pod počítadlem IMG 12/43. Fotky bez popisku nech jako obyčejný text.
- **Odkaz na konkrétní fotku:** `https://abnmarty.me/#foto-12` otevře rovnou fotku `12.webp` (v prohlížeči je na to tlačítko „odkaz“).
- **Jiné video:** změň `YOUTUBE_VIDEO_ID` v `src/components/VideoSection.tsx`.
- **Skills:** uprav pole `SKILLS` v `src/components/SkillsSection.tsx`.
- **Verze v horní liště:** bere se z pole `version` v `package.json`.
