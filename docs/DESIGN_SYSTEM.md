# BOOK-KARO design system: type, icons, spacing, shape and layout

Tokens live in `frontend/src/index.css`.

## Principles

1. **One thing looks one way** (Don't Make Me Think). A title, a gutter and a card sit in the same place on every screen, so nobody has to re-learn a page.
2. **Edges signify** (The Design of Everyday Things). A darker border means "you can type or click here". A light border only separates.
3. **Proximity shows grouping.** Space inside a group is smaller than space between groups.

## Type

System font. No web font is downloaded.

| Token | Size | Use |
|---|---|---|
| `--font-xs` | 12 | captions |
| `--font-sm` | 14 | helper text, table cells |
| `--font-base` | 16 | body |
| `--font-lg` | 18 | lead text |
| `--font-xl` | 20 | card titles |
| `--font-2xl` | 24 | section headings |
| `--font-3xl` | 30 | page titles |
| `--font-4xl` | 36 | hero, large figures |

Weights: `--weight-regular` 400, `--weight-semibold` 600, `--weight-bold` 700.

Page titles are navy, left-aligned, `--font-page-title` (30, 24 on phone). `App.css` sets this for every `h1` in the page, so a new page needs no title styles. Hero banners, the 403 page and the payment result message stay centred.

## Icons

[Lucide](https://lucide.dev/icons) through `lucide-react`. Import with the `Icon` suffix: `import { SearchIcon } from 'lucide-react';`.

| Size | Use |
|---|---|
| 16 | inline with text, table actions |
| 20 | controls, close buttons |
| 24 | navigation, feature and category tiles |
| 48 | empty states and result screens |

- Stroke stays at the default 2. Colour follows the text (`currentColor`).
- A button whose only content is an icon needs an `aria-label`. Add a visible word when the icon is not widely known.
- No emoji, text symbols (arrows, ticks, stars, crosses) or CSS-drawn shapes as icons. Use `className="rating-star"` for the filled rating star.
- In CSS pseudo-elements, mask with `--icon-check`, `--icon-alert` or `--icon-star`.
- Chart drawings (the analytics donuts) are data graphics, not icons.

## Spacing

| Token | Desktop | Phone | Use |
|---|---|---|---|
| `--spacing-xs` | 4 | 4 | icon to label |
| `--spacing-sm` | 8 | 8 | inside a control |
| `--spacing-ms` | 12 | 12 | control padding, tight lists |
| `--spacing-md` | 16 | 16 | related items |
| `--spacing-lg` | 24 | 24 | card padding, between cards |
| `--spacing-xl` | 32 | 32 | between groups, page top |
| `--spacing-2xl` | 48 | 32 | between sections |
| `--spacing-3xl` | 64 | 48 | hero, empty states |

Fixed lengths are fine only where they size one object (an icon, room for a button inside an input).

## Corners

`--radius-sm` 4 (checkboxes, small tags), `--radius-md` 8 (buttons, inputs, tabs), `--radius-lg` 12 (cards, tables), `--radius-xl` 16 (dialogs), `--radius-full` (pills). `50%` for circles.

## Borders

| Need | Value |
|---|---|
| Card, divider, table row | `var(--border-width) solid var(--border-color)` |
| Input, select, textarea | `var(--border-width) solid var(--border-strong)` |
| Selected state, outline button | `var(--border-width-strong)` in the state colour |
| Status stripe | `var(--border-width-accent)` on one side |

## Shadows and focus

`--shadow-sm` resting, `--shadow-md` hover or raised, `--shadow-lg` menus and dialogs, `--focus-ring` around the focused field.

## Page layout

- `--navbar-height` (64 desktop, 56 phone) is both the navbar's height and the space reserved for it. Anything fixed below the navbar uses it.
- `--page-gutter` is 24 desktop, 16 phone.
- Customer and public pages: `--page-width` (1200) through `.container`. Admin and vendor: `--page-width-wide` (1400).
- The page background is light grey; content sits on white cards.
- A new page adds its root class to the matching list in `App.css`.

## Breakpoints

Media queries cannot read variables. Use 768px (phone) for new rules. The older 480, 576, 600, 640, 900, 968, 1000 and 1200 values still exist.
