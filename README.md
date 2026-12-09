# Rhum's Variety Store inventory

Inventory for the store's school supplies: what came in, what went out, and which stock is oldest.

Built with Next.js and Supabase, deployed on Vercel.

## How old and new stock are told apart

Every "Stock in" is saved as its own delivery (a batch) with the date it was received.

- Stock out uses up the oldest delivery first, unless you pick a specific delivery.
- Each delivery is marked New, Aging or Old from its age. The defaults are 90 and 180 days; change them in Settings.
- The Old stock page lists the oldest deliveries first, with a "Take out" button to record them as sold or disposed.
- Nothing in the history is edited or deleted. A mistake is fixed with a new entry in the other direction ("Recount found more / less").

## What else it does

- **Categories and subcategories** (Pens > Markers), set up in Settings.
- **Units**: an item is counted in its smallest unit (pc, pack) and can also come in bigger ones (box of 50, ream), each with its own price. Stock in, stock out and orders accept any of them.
- **Price list**: every item and unit with its price, editable in place. "Save as PDF" prints a clean customer copy; "Download spreadsheet" gives a CSV. Stock counts and costs are never on it.
- **Orders**: who it is for and what they are getting. Saving takes the inventory items out of stock and makes the delivery receipt in the store's own format (`src/features/orders/components/receipt-sheet.tsx`). Lines that are not inventory items are just written on the receipt.

## Run it on your computer

Needs Node, pnpm and Docker.

```bash
pnpm install
pnpm db:start        # local Supabase, on ports 55321-55329
cp .env.example .env.local   # then fill in from: pnpm exec supabase status -o env
pnpm seed:demo       # optional: sample items and a demo sign-in (local only)
pnpm dev
```

`pnpm db:reset` wipes the local database and re-applies `supabase/migrations`.
After changing the schema, run `pnpm db:types` to refresh `src/lib/database.types.ts`.

## Put it online

1. Create a project at supabase.com.
2. Apply the schema: `pnpm exec supabase link --project-ref <ref>` then `pnpm exec supabase db push`.
3. In Supabase, turn off sign-ups (Authentication -> Sign In / Providers -> "Allow new users to sign up").
4. Import the GitHub repo in Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Create a sign-in for each person: put the production URL and secret key in `.env.local`, then
   `pnpm create-user --username rhum --name "Their Name"`.

People sign in with a username, not an email. Supabase still keeps an email for each account, so the
script uses the username at a made-up staff domain (`src/features/auth/username.ts`); no mail is ever
sent to it. If Supabase refuses that address when you create the first account, set `STAFF_EMAIL_DOMAIN`
to a domain you own, in `.env.local` and in Vercel.

### Accounts and who counts as staff

Signing in is not enough to see anything: the account must also be marked as staff
(`is_staff` on its row in the `profiles` table). Accounts made with `pnpm create-user` are marked
automatically.

- **Adding someone from the Supabase dashboard:** Authentication, Users, Add user, with the email
  `theirname@staff.rhumsvariety.store` and Auto Confirm ticked. Then open Table Editor, `profiles`,
  tick `is_staff` on their row and set `full_name`. Until `is_staff` is ticked they are told the account
  is not switched on.
- **Removing someone:** untick `is_staff` on their `profiles` row. They are locked out at once, and
  everything they recorded keeps their name. Do not delete the user: that removes their name from
  the history.
- **Forgotten password:** set a new one for them in the dashboard. There is no reset email.

There is no public sign-up page. Everyone marked as staff can do everything.

## Where things are

- `supabase/migrations` - tables, the stock in / stock out rules, and who can read what.
- `src/features/inventory` - queries, server actions and the stock forms.
- `src/features/orders` - orders and the delivery receipt.
- `src/app/(app)` - the pages: Overview, Items, Stock in, Stock out, Old stock, History, Settings.
- `src/lib/shop.ts` - the store name shown in the app, and the letterhead on delivery receipts.
