This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Catalog seeding (database)

The catalog lives in Postgres (`Product` + `ProductVariant`, grouped by
barcode from the supplier stock file). `lib/all-stock.csv` is a **local-only,
gitignored import source** — it is never deployed and never read at runtime,
so the Vercel/CI build cannot seed. For **each environment**, from a machine
that has the CSV:

```bash
pnpm db:migrate   # apply migrations (incl. product_variants_from_csv)
pnpm db:seed      # clean reseed: CSV products/variants + curated lens care
```

The seed fails loudly (and leaves the DB untouched) when `lib/all-stock.csv`
is missing. `lib/real-products.json` is frozen match input only (photos,
names, compare-at prices keyed by barcode token). Until an environment is
seeded, the storefront falls back to lens-care listings only. Optional demo
orders: `pnpm db:seed:demo`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
