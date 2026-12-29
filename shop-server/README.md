# iMart shop server

Runs the hidden test shop on Cloudflare: customer orders (pay in store), collection times, emails and the staff phone app at `/staff/`.

- `npm run dev` starts it on this computer. Put `SITE_PASSWORD=...` and `SETUP_CODE=...` in `.dev.vars` first.
- `npm test` starts a fresh copy and runs through every order situation.
- `npm run deploy` puts it on Cloudflare. This happens by itself on every push: Worker `imart-shop-test`, Settings → Builds, production branch `claude/project-thread-7rsm8v`, root directory `/shop-server`, no build command, deploy command `npm run deploy`, preview builds off.

Secrets, typed into Cloudflare and never saved here:

| Name | What it is |
|---|---|
| `SITE_PASSWORD` | Opens the hidden test shop (8 characters or more) |
| `SETUP_CODE` | Needed once, to make the first manager (12 characters or more) |
| `RESEND_KEY`, `MAIL_FROM` | Optional. Without them emails are only shown in the staff app |
| `PUBLIC_SHOP` | Set to `yes` on opening day to remove the password page |

Prices come from `shop/products.js` plus any change made in the staff app. In-store offers are in `shop/offers.js`: a dated offer starts and stops by itself (Glasgow time), and a customer keeps the price shown when they ordered. Never commit sales figures: this repository is public.

Order numbers look like `TUE-W1001`: day of collection, store (W is West End), and a running number that never starts again. Only the colleague who started packing an order can tick its items; another can take it over with 由我接手.
