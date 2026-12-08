# AI Capital Monitor

A source-linked starter tracker for 2025 and 2026, with 11 reported-spending rows, 10 project disclosures and two financing flows. The launch snapshot is December 7, 2026. Most current calendar-year issuer comparisons end September 30, 2026. The seed dataset emphasizes public disclosures and has incomplete global coverage.

## Deploy through GitHub and Vercel

1. Extract the ZIP. Put its contents at the root of a new GitHub repository. The root contains `vercel.json` and the `public` directory.
2. In Vercel, choose **Add New → Project** and import the repository. Keep the repository root selected. The included config serves `public` with no build step. If prompted for a preset, choose **Other**.
3. Deploy. Subsequent pushes to the production branch update the deployment. The site needs no environment variables or external APIs.

If Vercel returns `404 NOT_FOUND`, check the deployment’s source commit and branch. The deployed root must directly contain `vercel.json` and `public/index.html`. In Vercel → Settings → Build and Deployment, use the repository root (or the subfolder containing both files), the Other preset, an empty build command if overridden, and `public` as the output directory if overridden. Deploy the commit containing the extracted files. Visit the latest Ready deployment directly to check whether the production domain is pointing to it.

The Vercel configuration explicitly routes `/` to `/index.html`. If the new deployment URL still returns 404 at both paths, inspect the deployment’s Source and build settings for a missing homepage or mismatched root.

Local preview from the extracted directory

```sh
python3 -m http.server 8000 --directory public
```

Open http://localhost:8000.

## Tables and units

All amounts in the JSON are billions of original currency. Null means undisclosed. Investors can be a named consortium in this iteration. Project dates are disclosure dates, while the corporate ledger uses reporting period end. A 2025 announcement can cover spend in later years.

| Table | Grain | Key fields |
|---|---|---|
| Reported spending | One issuer, metric and period | ID, investor and type, period dates, year, amount, currency, accounting basis, AI attribution, corporate funding context, uses, purpose and sources |
| Projects and commitments | One disclosed campus, site, program or material scope update | ID, related project, region, location, announcement date, amount and qualifier, basis, status, funding, use, purpose, description and five facility metrics |
| Financing flows | One observable funding event for a project | ID, linked project ID, investor or payer, type, amount, currency, event date, funding instrument or source, recipient where known, purpose and evidence |
| Sources | One document | Stable source ID, title and URL |

Keep project estimates, signed funding, disbursements and capex paid as distinct observations with their own basis. Company-wide CapEx serves as a proxy for investment direction. Assign an AI-only amount only when a source gives it or when a documented estimate can be shown separately with explicit assumptions. Keep cash, lease principal and noncash leased assets on separate bases. Full-year and year-to-date periods overlap. Use matching intervals and consistent bases for comparisons.

Facility metrics are IT power capacity, installed compute, facility cost and scope, delivery schedule, and commercial economics. A phase-level build-cost estimate uses IT MW × comparable facility cost per IT MW + accelerator cost + other excluded costs. A market-value model would use contracted cash flows, operating costs, timing, remaining investment, residual value and risk. Project budgets often bundle power works, connectivity or hardware, so validate cost scope before deriving unit costs.

## Research and update process

1. Start with issuer filings and their capital-expenditure definitions. Reconcile matching dates and identify whether any AI-only amounts are explicit.
2. Research project operators, host-government releases, financing announcements, and utility or permits evidence. Record dates, source links, scope and status in `public/data/ledger.json`.
3. Tie financing and milestone updates to the same project family. Keep expansions separate from earlier project records and disclose overlaps. Capture project-level funding details only when attributable.
4. Validate IDs, sources, currencies, period boundaries and links. Serve locally, verify the updated filters and published CSV, and push the changes.
5. For later iterations, normalize investor and project entities into separate directories with role and participation records. Add phase-level CapEx paid, independent source confirmation, FX observations and historical revisions. Prioritize audited AI-specific spend and region coverage before producing any global estimate.

The initial dataset is updated by editing the JSON and committing changes. There is no live ingestion pipeline. The chart is configured for 2025 and 2026 January–September comparisons.
