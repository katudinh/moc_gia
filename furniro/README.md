# Furniro — Furniture E-commerce Template

Furniro is a clean, modern furniture store template built with [Next.js](https://nextjs.org),
[Hummingbird React](https://react.hbui.dev) and [Tailwind CSS](https://tailwindcss.com).

## Features

- **Home page**: hero with a new-collection card, "Browse The Range" categories, product grid with hover
  actions, room-inspiration slider, #FuniroFurniture photo collage and footer with newsletter sign-up.
- **Shop page**: all products with a filter drawer (category, price range, on sale, new arrivals), sorting,
  products per page, grid/list view and pagination. The state lives in the URL (`/shop?category=dining&sort=price-asc`),
  so results can be bookmarked and shared and the back button works.
- **Product pages** (one per product, `/product/<id>`): photo gallery, rating, size and colour options,
  quantity, add to cart / compare, share links, Description / Additional Information / Reviews tabs and
  related products.
- **Cart**: a slide-in mini cart from the header icon and a full cart page with editable quantities and totals.
- **Product comparison**: up to three products side by side (general, product, dimensions and warranty specs),
  filled from the "Compare" buttons or the "Add A Product" picker.
- **Checkout**: billing form with validation (country-aware province field), order summary from the cart,
  payment method choice and an order confirmation. Demo only — connect `onSubmit` to your order API.
- **Contact**: address, phone and opening hours with a validated contact form (demo submit).
- **404 page** in the same style.
- **Working store basics**: add to cart (with a header badge and toast), wishlist ("Like") and compare lists,
  kept in the browser so they survive a reload.
- **Fully responsive**, from phones to wide screens, with a slide-in mobile menu.
- **Accessible**: product actions open on hover, keyboard focus or tap; the slider works with buttons, dots,
  swipe and arrow keys; motion respects "reduce motion".
- **Static export**: `pnpm build` writes plain HTML/CSS/JS to `out/` — host it anywhere, no Node server needed.

## Quick start

Requires Node.js 20.9+ and pnpm (npm or yarn also work).

```bash
pnpm install
pnpm dev        # http://localhost:3000/furniro
pnpm build      # static site in out/
pnpm preview    # serve out/ at http://localhost:4313/furniro/
```

Upload the contents of `out/` to your host.

### Serving from a different folder

The site is built for `https://your-domain.com/furniro/`. To serve it from the domain root or another
folder, change `basePath` in `next.config.ts` (e.g. `''` for the root) and rebuild.

So that `/furniro/404` and missing pages show the custom 404 page, point your server's error page to `404.html`:

- **Apache** (`.htaccess`): `ErrorDocument 404 /furniro/404.html`
- **nginx**: `error_page 404 /furniro/404.html;` and `try_files $uri $uri.html $uri/ =404;`
- Netlify, Vercel, Cloudflare Pages and GitHub Pages pick up `404.html` automatically.

## Project structure

```
src/
  app/                   layout.tsx (fonts, header, footer, toaster), page.tsx (home), shop/, product/[id]/,
                         cart/, comparison/, checkout/, contact/,
                         not-found.tsx, globals.css
  assets/photos/         product, room and gallery photos (WebP)
  components/home/       Hero, BrowseRange, OurProducts, Rooms + RoomsSlider, Gallery
  components/product/    ProductCard (grid card with overlay actions, list row, badges, prices)
  components/shop/       ShopView (toolbar, filters, results, pagination), useShopQuery (URL state)
  components/cart/       MiniCart (drawer), CartView (cart page), useCartLines
  components/compare/    ComparisonView (comparison table)
  components/checkout/   CheckoutView          components/contact/  ContactView
  components/forms/      Field, SelectField, TextareaField and a small validate() helper
  lib/regions.ts         countries and provinces for the checkout form
  lib/catalog.ts         product-page content (SKU, rating, specs, gallery, reviews) and related products
  components/layout/     Header (nav, counters, mobile drawer), Footer, NewsletterForm, Logo,
                         PageBanner (title + breadcrumb), Features (quality / warranty / shipping / support)
  lib/data.ts            all content: navigation, categories, products, rooms, gallery, footer
  lib/cart.tsx           cart / wishlist / compare store (React context + localStorage)
  lib/format.ts          price formatting (Rp) and the basePath helper
build/                   preview server, zip script, image optimizer
```

## Customizing

- **Content and products**: edit `src/lib/data.ts`. Products are a plain array — add, remove or reorder them;
  each has a `category` from `categoryList`, which drives the Shop filters. `productsPerPage` sets how many the
  home page shows.
- **Currency**: change `formatPrice` in `src/lib/format.ts` (e.g. `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`).
- **Colors and fonts**: change the variables in the `@theme` block of `src/app/globals.css`
  (`--color-primary` is the gold). Fonts are loaded with `next/font` in `src/app/layout.tsx`.
- **Components**: the mobile menu (Drawer), toasts, buttons and badges come from Hummingbird React. See the
  [Hummingbird React docs](https://react.hbui.dev/docs/components/overview).
- **Photos**: replace files in `src/assets/photos/`. To convert new PNG/JPG originals, put them in
  `design/originals/` and adjust `build/optimize-images.mjs`, then run `node build/optimize-images.mjs`.
- **Backend**: the cart lives in `src/lib/cart.tsx`; swap its localStorage load/save for your store's API.

## Credits

- Design by UI-UX Expert
- Icons by [Lucide](https://lucide.dev)
- Fonts: [Poppins](https://fonts.google.com/specimen/Poppins) and [Montserrat](https://fonts.google.com/specimen/Montserrat)
- Built by [ThemeWagon](https://themewagon.com)

## License

[MIT](LICENSE)
