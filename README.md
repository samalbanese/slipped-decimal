# Slipped Decimal

A free check for Shopify product exports, live at [slippeddecimal.samalbanese.com](https://slippeddecimal.samalbanese.com). Drop the file in and see which products have a wrong price, a zero weight, a SKU that belongs to something else or a missing picture, worst first, with the row and what to change.

It is named after one of the mistakes it catches: a 48.00 item saved as 4.80.

![A wall of 378 tiles, one for each product in a made-up shop, beside the list of problems found](.github/wall.png)

Every active product is one tile, colored by its worst problem, with a bar inside for each variant. Choose a problem to light up only the products that have it. Choose a tile to see the value in the file and what to do about it. **Try a made-up shop** loads an invented one.

The file is read in the browser tab and never uploaded. The site is served with a rule (`connect-src 'none'` in [`public/_headers`](public/_headers)) that stops the page from sending data anywhere. There is no account, no app to install and nothing to connect to your shop.

## What it looks for

| Group               | What it looks for                                                                                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Costs you money** | A zero or blank price, a slipped decimal or a variant priced under a sixth of its siblings, one SKU on different products, a shipped item that weighs nothing                                                                        |
| **Costs you sales** | A compare-at price that is not above the price, no picture, a live test or "Copy of" product, two variants with the same options, one option spelled several ways (Grey and Gray, S and Small), little or no description, no barcode |
| **Tidy up**         | Other wide price gaps between variants, prices that aren't plain numbers, repeated titles, missing SKUs, product types or vendors spelled several ways, pictures without alt text                                                    |

A missing SEO title or description is listed as optional, because Shopify falls back to the product's own.

## What to know before you trust it

- **It compares a price with the other variants of the same product.** If a whole product or a whole category is priced wrong the same way, nothing looks out of place and it says nothing.
- **It never estimates lost revenue.** An export doesn't hold the numbers for that.
- **It has been tested on invented shops,** not yet on a real shop's export.
- **Files it reads.** The classic column names (`Handle`, `Variant Price`) and the [current ones](https://help.shopify.com/en/manual/products/import-export/using-csv) (`URL handle`, `Price`), extra variant and image rows, and several files from one split export. The files can be dropped in any order. Draft, archived and unlisted products are counted, not checked.
- **What it leaves alone.** Bigger packs and larger sizes that cost more, going by the weight or a size in the option name (24x36, 1 lb), clearance prices that show the old price, free samples, zero weights on gift cards and digital items, and vendors with three or more products that never carry a barcode. If at least 80% of what a shop ships has no weight, that moves to Tidy up, since flat or free shipping doesn't need it. Products with only two or three variants are checked for prices ten or a hundred times out, and nothing finer. Two variants that far apart go under Tidy up, since neither can be called the wrong one. A slipped decimal on the largest of several named sizes, such as a 24x36 print beside smaller ones, is not caught.
- **What you take away.** A fix list CSV with one line per cell to change, for whatever is lit on the wall, and a one-page HTML report to print.

## Get the file

In Shopify admin open **Products**, choose **Export**, then all products as a CSV file. If you get several files, drop them all in together.

## Run it yourself

Needs Node 22 or newer.

```sh
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` type-checks and builds the static site into `dist/`.

## How it is put together

- `packages/checks` holds the checks and the export reader. It has no framework and no dependencies: `examine(files)` takes rows of text and returns a report.
- `src` is the page: React, modular components in `src/components/`, one canvas for the wall, and a worker that reads and checks the files so a big shop doesn't freeze the tab. Click a severity heading to filter the wall and export a targeted fix list.
- Unit tests sit beside the code in `packages/checks/src/*.test.ts`, `src/*.test.ts`, `src/parse/table.test.ts` and `samples/answer-key.test.ts`.
- `samples` holds the made-up shop of 400 products and an [answer key](samples/answer-key.json). A test proves the checker finds exactly the 362 cells that were planted, under both sets of Shopify column names. `npm run samples` regenerates both. Add `-- --large 10000` for a 10,000-product file.

## Who made it

[Sam Albanese](https://samalbanese.com) built it by directing AI agents, after 11 years in e-commerce operations. MIT license. It started as part of [Marketplace Operations Studio](https://github.com/samalbanese/catalog-health). Not made by, endorsed by or connected to Shopify.
