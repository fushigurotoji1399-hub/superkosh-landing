# Superkosh — Landing Page

Landing page estática de anúncio da Superkosh, com copy em português-br e CTAs que abrem o login da plataforma.

## Publicação

- GitHub: `https://github.com/fushigurotoji1399-hub/superkosh-landing`
- Vercel: `https://superkosh-landing.vercel.app/`

## URL de destino dos CTAs

`https://antecipa.superkosh.site/identity/account/login?ReturnUrl=%2FAutenticacao%2FHome`

## Executar localmente

```powershell
cd C:\Users\DaMa\Documents\blackops\superkosh-landing
python -m http.server 4173
```

Depois abra `http://127.0.0.1:4173/`.

## Estrutura

- `index.html`: página completa.
- `styles.css`: identidade visual, layout responsivo e movimento.
- `script.js`: menu mobile, revelação progressiva, FAQ e parallax do hero.
- `assets/`: logo e favicon da Superkosh.
- `BRIEFING.md`: briefing estratégico e direção criativa.
- `COPY.md`: copy completa da página.
- `vercel.json`: cabeçalhos de segurança para a Vercel.

## Deploy

O projeto é estático e não exige build.

### GitHub

```powershell
git init
git add .
git commit -m "feat: landing page Superkosh"
gh repo create superkosh-landing --public --source=. --remote=origin --push
```

### Vercel

```powershell
vercel --prod --yes
```

## Observações

- Os números do painel no hero são um exemplo ilustrativo.
- O CTA principal aponta para o login original da Superkosh.
- O layout respeita `prefers-reduced-motion`.
