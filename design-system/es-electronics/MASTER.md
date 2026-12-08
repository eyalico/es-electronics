# ES Electronics — Master Design System

## Context

- Product: ES Electronics home electronics and electrical products.
- Audiences: B2C customers and B2B businesses/organizations.
- Primary surface: Hebrew RTL landing page and lead form.
- Stack: Next.js + React + plain CSS.

## Design direction

Use a calm, professional, conversion-oriented system: Accessible & Ethical + Minimalism/Swiss Style, with a restrained blue/navy brand accent. The page should feel trustworthy for B2B and approachable for B2C.

## Verified recommendations used

The UI/UX Pro Max data was checked for these matching product profiles:

- `B2B Service`: Accessible & Ethical + Minimalism & Swiss Style; Feature-Rich Showcase; professional blue + neutral grey; RTL level `full`.
- `E-commerce`: Vibrant & Block-based with a Feature-Rich Showcase; brand primary + success green; RTL level `partial`.

The implementation combines the B2B profile as the foundation with a small amount of e-commerce emphasis around product categories and CTAs. Directional icons and arrows must be checked in RTL.

## Tokens

```css
--ink: #10253f;
--blue: #1678d4;
--blue-dark: #0b55a2;
--surface: #f5f9fd;
--line: #dbe7f2;
--muted: #63758a;
--success: #1b7850;
--danger: #ad4738;
```

## Layout and interaction rules

- Keep one primary CTA per section; secondary links are visually subordinate.
- Preserve visible labels for every form field; never rely on placeholders alone.
- Maintain keyboard-visible focus rings and a logical RTL reading order.
- Keep interactive targets at least 44px high and provide loading feedback on submission.
- Keep body text at a readable size and avoid horizontal overflow at narrow widths.
- Respect `prefers-reduced-motion`.
- Use text/SVG semantics for icons; never rely on color alone for status.

## B2C/B2B behavior

- Present two clear audience cards before the form.
- Store the selected audience in `CustomerType` (`B2C` or `B2B`).
- For B2C, `Company` is automatically set to `לקוח פרטי`.
- For B2B, `Company` is required and accepts the organization name.

## Source and scope note

This file is a project-level synthesis of the verified UI/UX Pro Max catalog matches and the skill's quick-reference rules. It is not a replacement for the source skill files.
