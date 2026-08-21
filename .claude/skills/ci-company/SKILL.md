---
name: ci-company
description: Applies CI-Company's official brand identity — primary/secondary/accent colors and typography (Kanit + sans-serif) — to any UI, website, or application design. Use this skill whenever building or styling a website, web app, dashboard, landing page, mobile app screen, or UI mockup, and whenever the user asks to "use the company colors", "apply brand colors", "match CI-Company", "corporate identity", or wants a consistent color scheme/typography for a business app — even if they don't name the skill directly.
---

# CI-Company Brand Identity

A fixed, non-negotiable color and typography spec for CI-Company. Apply it any time you generate CSS, Tailwind config, design tokens, HTML/React components, mockups, or Artifacts for a CI-Company product — don't substitute other colors or fonts unless the user explicitly asks for an exception.

## Color Palette

| Role | Hex | RGB | Use for |
|------|-----|-----|---------|
| Primary | `#2486FF` | 36, 134, 255 | Main brand color: primary buttons, links, active states, key highlights, focus rings |
| Secondary | `#0D1B2A` | 13, 27, 42 | Dark navy: headers/nav bars, footers, body text on light backgrounds, dark-mode surface backgrounds |
| Accent | `#D4F73F` | 212, 247, 63 | High-energy yellow-green: sparingly for CTAs, badges, highlights, hover states, small decorative elements |

**Contrast notes** — the accent color is very light and low-contrast against white or light backgrounds. Never place white or light text directly on the accent color; use Secondary (`#0D1B2A`) as the text color on accent surfaces. Conversely, Primary and Accent both read well as text or icons on the dark Secondary background. Always spot-check contrast (aim for WCAG AA, 4.5:1 for body text) rather than assuming — accent especially fails against white.

**Suggested neutrals** (not officially branded, but useful alongside the palette): white (`#FFFFFF`) or a very light gray (`#F5F7FA`) for page backgrounds, and a mid gray (`#6B7280`) for secondary/muted text. Derive light/dark tints of Primary and Secondary (e.g. 10% and 90% mixes with white/black) for hover and disabled states rather than inventing new hues.

## Typography

- **Primary font**: `Kanit` — a Google Font with full Thai and Latin support. Use it for all headings and body text so Thai and English content share one consistent voice.
- **Fallback stack**: generic `sans-serif` (the platform's default sans font) when Kanit isn't loaded yet or fails to load.
- **Font stack to use everywhere**: `'Kanit', sans-serif`

### Loading Kanit

Google Fonts (works in standard web pages and Artifacts, since Google Fonts is allow-listed even under a strict CSP):

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700&display=swap" rel="stylesheet">
```

```css
body {
  font-family: 'Kanit', sans-serif;
}
```

## Implementation snippets

**CSS variables** (drop into `:root`):

```css
:root {
  --color-primary: #2486FF;
  --color-secondary: #0D1B2A;
  --color-accent: #D4F73F;
  --font-brand: 'Kanit', sans-serif;
}
```

**Tailwind CSS** (`tailwind.config.js`):

```js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: '#2486FF',
        secondary: '#0D1B2A',
        accent: '#D4F73F',
      },
      fontFamily: {
        brand: ['Kanit', 'sans-serif'],
      },
    },
  },
}
```

## Applying the palette

- **Buttons**: primary action = Primary background with white or Secondary text (check contrast); secondary/ghost buttons = Secondary or neutral border with Secondary text; use Accent only for a single standout CTA per screen, not for every button.
- **Navigation / headers / footers**: Secondary as the background, with Primary or white for active/link states.
- **Cards / surfaces**: light neutral or white background, Secondary for text, Primary for interactive elements (links, icons), Accent used only as a small badge, tag, or highlight — never as a large fill next to body text.
- **Dark mode**: Secondary becomes the base surface color; keep Primary as-is for links/actions; use Accent even more sparingly since it's already eye-catching against dark backgrounds.
- **Data viz / charts**: Primary and Secondary make a strong two-tone base; Accent works as a single emphasis color (e.g. highlighting one series or the current period) but avoid using it for multiple categorical series since it's too dominant.

When a design task doesn't specify colors or fonts, default to this palette without asking. If the user requests colors that conflict with this spec, follow their explicit request but mention that it deviates from the CI-Company palette.
