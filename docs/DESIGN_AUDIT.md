# Design audit, 28 December 2026

Method: read all stylesheets; screenshot public, customer, vendor and admin screens at 1280px and 375px against a local copy with sample data.

## Fixed

**Broken**
- About a dozen CSS variables were used but never defined (for example `--spacing-3xl`, `--primary`, `--text-muted`), so those rules did nothing.
- The navbar was 77-84px tall with 70px reserved, hiding the top of each page.
- Admin Services tabs were unstyled unless Admin Vendors had been opened first.
- Service cards: the favorite button covered the category label.
- Admin Users: the role menu showed "VENDC".
- Help Center quick actions showed empty blue circles.
- Phone: Contact boxes spilled past their card; announcement and banner titles squeezed their buttons off screen.
- Password reset and vendor application text ran into the next field.

**Inconsistent**

| Distinct values in the stylesheets | Before | After |
|---|---|---|
| `padding` | 138 | 79 |
| `gap` | 30 | 10 |
| `border-radius` | 28 | 14 |
| `border` | 69 | 54 |
| `box-shadow` | 120 | 79 |

- Admin and vendor pages used widths of 1200, 1400, 1600 and 1800px, and paddings of 24 or 32px.
- Some pages were white and some grey.
- Greys for borders (`#ddd`, `#e0e0e0`, `#e2e8f0`, `#dee2e6` and others) are now two tokens.
- Focusing an element changed its corner radius.

## Fixed in the second pass

- Money is written `₹` everywhere.
- Buttons use the palette and are flat; off-palette blues, greens, reds and purple are gone.
- Filter tabs have one look and status badges one shape and colour per state (set in `App.css`).
- Admin Services card labels are spaced from their values; coupon summary tiles are laid out.

## Still open (not changed)

- Platform Analytics keeps its underline tabs: they switch views rather than filter a list.
- Many hex colours remain, mostly status shades with no token yet.
- Eight phone breakpoints.

## Typography: T1 chosen and applied

63 font sizes and 8 weights are in use; page titles differ in size, colour (navy or near-black) and alignment.

| | Option | Effect |
|---|---|---|
| **T1 (recommended)** | Keep the system font. Adopt the scale already written in `UI_UX_GUIDELINES.md`: 12, 14, 16, 18, 20, 24, 30, 36. Weights 400, 600, 700. All page titles navy, 30px (24 on phone), left-aligned. | No download, consistent, small visible change |
| T2 | T1 with a self-hosted Inter | Same look on Windows, Android and iOS; adds a font file |
| T3 | Larger base: 17px body, 15px minimum | Easier to read; admin tables get longer |

## Icons: I1 chosen and applied

Today: 262 hand-pasted inline SVGs in 55 files (mostly one outline style), emoji for category tiles, text symbols for stars, ticks and arrows, CSS shapes on the home page that read as a ring, a square and a blob, and empty boxes on the Availability totals.

| | Option | Effect |
|---|---|---|
| **I1 (recommended)** | Add `lucide-react` (matches the current outline style). One size set (16, 20, 24), stroke 2. Replace emoji, symbols and CSS shapes. | One source, consistent; one new dependency |
| I2 | No dependency: our own `Icon` component holding the SVGs we already use | Same result, more code to maintain |
| I3 | Only fix the home page shapes and Availability boxes | Smallest change; emoji and symbols stay |

Applied: every icon that is the only label on a button has an accessible name.
