# Working context — College OLX

A running handoff file. **Read this first when starting a new session**, then
`docs/design-system.md` before touching any UI.

Keep it current: when a chunk of work lands, move it from "Next up" to "Done"
and add anything a cold reader could not infer from the code.

Last updated: 2026-11-23 (the wanted board filters by intent, and the matcher reads the reference photo)

---

## Where the project stands

The backend auth flow (register → verify email → OTP → login → refresh) is
wired end to end, and the whole product loop closes: post → find → chat →
offer → accept → meet and verify → confirm → review → trust score. The
moderation loop closes too: a student reports a listing, a person or a
message, and it lands in a moderator's queue. Both frontends run on the same
Comic Noir system.

| App | Port | State |
|---|---|---|
| `/server` | 5000 | Complete — every route the two frontends use is built and role-gated |
| `/client` | 5173 | Comic Noir throughout — every student-facing screen is built |
| `/admin` | 5174 | Complete — every sidebar page is built, dashboard charts and live ticker included |

The database holds **real accounts and real content alongside demo data** —
see "Demo content lives in the database on purpose" below before writing any
script that touches it.

---

## The theme

**Comic Noir** — a graphic-novel page rendered as a UI. Newsprint paper ground,
true-black ink borders, one crimson accent, halftone dots everywhere, panels
instead of cards, Bangers + Work Sans.

The full spec is `docs/design-system.md`. Do not design from memory — the rules
that get broken by accident (one crimson element per region, captions are
narration not labels, no second accent for states) are listed in §10 there.

Three non-obvious decisions:

- **No dark mode.** The paper ground *is* the theme. `darkMode` was removed
  from the Tailwind config and `DarkModeSync` was deleted from `App.jsx`. The
  `darkMode` flag still sits unused in `uiSlice` — remove it when the Navbar
  gets converted.
- **GSAP is the single motion engine.** `src/lib/motion.js` holds the whole
  vocabulary (`panelWipe`, `slabIn`, `stampIn`, `lineIn`) and every component
  goes through it, so `prefers-reduced-motion` is handled in one place. Never
  call `gsap.from()` directly in a component. `framer-motion` has been removed
  — Modal was its only user and now runs on GSAP too.
- **Sonner `richColors` is off** — it ships green/red, a second and third
  accent. Errors go crimson, success stays on paper.
- **Never pass `unstyled: true` to the Toaster.** It drops sonner's
  `[data-styled]` rule, which is what supplies width, display and padding —
  the toast collapses to a zero-size box and nothing appears on screen. This
  bit us once. Sonner keeps its layout and mount animation; the Comic Noir
  paint is applied in the "Toasts" block at the bottom of `index.css`, outside
  `@layer` and with `!important`, because sonner injects its stylesheet at
  runtime after Tailwind's utilities.

---

## Done

### Foundation
- `client/index.html` — Bangers + Work Sans, title/theme-color
- `client/tailwind.config.js` — replaced entirely with Comic Noir tokens
- `client/src/index.css` — panels, halftone screens, caption boxes, price
  slabs, speech bubbles, motion, reduced-motion guard

### Components
- **New:** `ui/Panel`, `ui/CaptionBox`, `ui/PriceSlab`, `ui/Wordmark`,
  `layout/AuthLayout`, `auth/AuthSplash`, `lib/motion.js`
- **Converted:** `ui/Button`, `ui/Input`, `ui/Badge`, `ui/Avatar`, `ui/Modal`,
  `ui/Skeleton`
- **Deleted:** `ui/Card`, `ui/WebPattern`, `ui/WebBackground`,
  `ui/TechBackground` (abandoned earlier direction — `Panel` replaces `Card`),
  and `src/App.css` (dead Vite scaffold)

### Screens
- `pages/auth/Login` — full-strength theme, 58/42 splash split
- `pages/auth/Register` — same split, adds branch/year/hostel
- `pages/auth/VerifyEmail` — was a stub; now waiting / checking / verified /
  failed states off `?token=`
- `pages/auth/VerifyPhone` — was a stub; now send-OTP then six-box code entry
  with paste, arrow keys and a 30s resend cooldown

### App shell (Navbar, BottomNav, PageWrapper, PanelGrid)
The masthead is flat ink, full-bleed, sticky — deliberately **not** a Panel.
Persistent chrome reads as a fixture; giving it the jagged clip-path made it
look like content instead of structure, so it's a plain bar with a hard 3px
ink border underneath.

Crimson budget for the masthead is spent on exactly two things: the Wordmark
(identity) and the search bar's GO button (the one action anyone might take).
Sell / Sign up use `variant="ink"` — a third crimson hit in one 64px strip
stopped reading as emphasis and started reading as wallpaper. `Button`'s
`link` variant gained a `tone` prop (`"ink"` default, `"paper"` for text on
dark grounds) to make that work.

`BottomNav`'s Sell tab is a raised **square**, not a circle — the spec allows
radius over 4px only on speech bubbles. It's this bar's one crimson element,
so the other tabs signal active state through paper-3 vs. steel brightness
and weight instead of colour.

New `layout/PanelGrid` wraps the 12-col / 9px-gap grid the spec calls for
(`grid-cols-4 md:grid-cols-8 xl:grid-cols-12 gap-[9px]`) — children size
themselves with Tailwind's own `col-span-*`. Nothing consumes it yet; Home is
first.

The notification bell has nowhere real to link yet — no notifications route
exists — so it points at `/profile` for now (see gaps below).

### Home page + ListingCard/Grid (built, real data — not a mock)
`pages/home/Home.jsx`: a Hero panel (night tone, one crimson phrase in the
headline, paper caption) + a sidebar (category list with real counts, a
"Yours" section when signed in, the one crimson "Sell something" button) +
the listing feed. All three `useQuery` calls hit the real API —
`GET /listings`, `GET /chat/conversations`, `GET /saved/items` — there is no
mock data anywhere in this page.

**Sidebar counts are a tally of one fetched page (`limit: 100`), not a true
aggregate** — there's no `/categories` count endpoint yet. Fine at current
listing volume; said explicitly in a code comment so nobody mistakes it for
exact once the catalogue grows. Selecting a category filters client-side
from that same fetched set — Home is a feed, not the search experience;
that's what Browse (next) is for.

`ListingCard` (`components/listing/ListingCard.jsx`) is the pattern every
future listing surface should copy: `Panel` with an `.art` well (photo
printed through the halftone screen, or a `Package` icon placeholder), a
condition `Badge` in the flush top-left corner, a `PriceSlab` bottom-right,
then title/meta/seller. **No `CaptionBox` on the card** — deliberately: a
caption is narration and there's no real narration to attach per card in a
grid, so the condition tag uses `Badge` (a factual tag) instead. `Verified`
only shows when `seller.isEmailVerified` is actually true — the listing
controller's `populate()` was extended (both `getAll` and `getById`) to
include that field, since the card must never claim a badge it can't back
with real da/:Llta.

`ListingGrid` (`components/listing/ListingGrid.jsx`) wraps `PanelGrid`, a
skeleton state, and an empty state. Card entrance index is offset `+1` and
capped at 11 so it staggers in after the Hero (index 0) without a long
feed's last card landing seconds late.

Verified against the real backend — `GET /listings` returns the one seeded
listing already in Atlas (`Used Physics Textbook`, seller `Ansh Bhardwaj`,
`isEmailVerified: false`) with the new field present.

### Post / edit / view listing (the core loop, closed)
`ListingForm` serves both create and edit — passing a `listing` switches it
to edit mode. **Create sends multipart** (photos ride along), **edit sends
JSON**: the server's PATCH route carries no upload middleware, so photos are
set at creation time only and the form hides the picker when editing. The
zod schema mirrors the server's Joi rules exactly (title 3-150, description
10-3000, price >= 0) so bad input fails readably instead of returning a 400.

`ImagePicker` previews through `.art.photo`, so what you see while picking
is what prints on the card. Limits mirror multer exactly (6 files, 5MB,
images only) and are enforced client-side so a student finds out before the
upload fails, not after. Object URLs are derived in a `useMemo` and revoked
in an effect cleanup — pushing them into state from an effect leaked.

`ListingDetail` + `ListingDetailPage`: gallery, deal panel, description,
seller. Save/unsave hits the real `/saved/items` endpoints; the view counter
is guarded by a ref because StrictMode double-invokes effects and would
otherwise double-count every dev page load.

**Form primitives were consolidated while building this.** `Input`,
`Textarea` and `Select` now share `ui/Field.jsx` (label + error chrome) and
`ui/fieldStyles.js` (the one class string). Three copies of that string is
exactly how the system drifts out of uniformity — add new controls on top of
these two, never by copying a class list. `fieldClass` lives in its own
`.js` module so `Field.jsx` exports only components and fast refresh works.

Verified end to end against the live backend: multipart create with a photo
(landed on Cloudinary), detail fetch, view increment, JSON edit, save and
unsave — all green. Test data removed afterwards.

### Browse + listing search/sort (built)
`pages/listings/Browse.jsx` — **all filter state lives in the URL**, not in
component state, so a filtered view is shareable, survives a refresh, and
the back button steps through filter changes instead of leaving the page.
Any filter change resets to page 1 (staying on page 5 of a result set that
just shrank shows an empty grid for no visible reason).
`placeholderData: keepPreviousData` keeps the current results on screen
while the next query runs, so tweaking a filter dims the grid rather than
collapsing it to skeletons.

`FilterPanel` is stateless — it renders `filters` and calls back. Paired
with `ActiveFilterChips` above the grid, because a filter you cannot see is
a filter you forget you set.

**Backend: `GET /listings` gained `q` and `sort`.** `sort` is one of
`recent` (default) / `price-asc` / `price-desc`.

`q` is a **case-insensitive regex on title + description, deliberately not
the model's `$text` index.** The UI searches as you type, and `$text` matches
whole words only — `"phys"` would return nothing for "Physics" and search
would feel broken mid-word. Verified: `q=phys` does match "Used Physics
Textbook". The tradeoff is that this does not use an index; move to `$text`
or Atlas Search if volume grows. Input goes through `escapeRegex` first, so
a stray `*` or `(` in the search box is matched literally instead of
throwing an invalid-regex error — verified with `q=*(`.

`SearchBar` gained `initialValue` (Browse seeds it from the URL) and now
holds `onSearch` in a ref, so the debounce effect neither goes stale nor
re-fires on every render, and does not fire at all until the field is
actually typed in.

### Messaging community posts + notification delivery (2026-09-15)

**`Conversation.listingId` was `required`**, so a want, a ride or a found
item had no way to be replied to at all. It is now optional, with a
`subject: { kind, refId, title }` subdocument alongside it. Listings keep
setting `listingId` exactly as before, so every existing thread, populate and
query is untouched; the other three kinds set `subject`. The title is
**denormalised on purpose** — otherwise the inbox needs a different populate
per kind just to render one line.

`POST /chat/conversations` now accepts either `{ listingId }` (unchanged) or
`{ subjectType, subjectId }`, resolves the owner from a `SUBJECTS` map, and
stays idempotent per subject. `MessageButton` drops onto any community card
and hides itself on your own post; labels are contextual ("I have one",
"Got a seat?", "I have seen it" / "That is mine").

**Nobody was being told about new messages.** Three separate causes:

1. **No popup.** `useNotifications` only pushed into Redux. It now raises a
   toast naming the sender, with an Open action — and stays quiet if you are
   already looking at that thread.
2. **Chat badge was permanently zero.** `chatSlice.setUnreadCount` existed
   since the scaffold and **nothing ever dispatched it**. `getConversations`
   now returns a real per-conversation `unreadCount` (one aggregate).
3. **Bell badge emptied on refresh.** It read from the `notif` slice, which
   only holds what arrived live on the current socket connection — so a
   reload showed zero with unread notifications waiting.

Both badges now come from the server via `useUnreadCounts`, sharing query
keys with the pages that render the same data, so a live `notification:new`
invalidates and updates them. **Do not move these back to Redux** — the
slices cannot be right on a cold load.

Socket notifications also name the sender now ("Hari Menon messaged you")
rather than "New message".

Verified with two real users: threads open on all three community kinds,
own-post blocked, idempotent, toast fires on the recipient naming the
sender, and **both badges survive a reload**.

### Sign out + event withdrawal (2026-09-15)
`hooks/useSignOut.js` is the single sign-out path — masthead menu and
Settings both use it. It clears the server cookies, disconnects the socket,
clears Redux **and `queryClient.clear()`**: without that last one the next
person to sign in on the same browser sees the previous user's cached
conversations, saved items and deals until each refetches.

The masthead avatar now opens an account menu (profile, panels, settings,
sign out) instead of linking straight to the profile — sign out has to be
where people look for it. The mobile menu got the same entries.

`EventCard` shows "Call it off" to the organiser instead of an RSVP (you are
already going). It confirms first, since `DELETE /events/:id` is
irreversible. The server was already organiser-scoped — a non-organiser gets
404.

**Found while testing: toasts were swallowing masthead clicks.** Sonner
renders top-right, directly over the chat, bell and avatar controls, so for
the 4 seconds a toast was up those buttons silently did nothing. The
symptom in the test was a click landing on an `LI`. Fixed with
`offset={{ top: 80 }}` on the Toaster — noted in `docs/client-summary.md`
so it does not get removed.

### Community input is validated (2026-09-15)
The four community `create` handlers spread `req.body` into the model
(`{ ...req.body, userId }`). Mongoose drops unknown keys, but every field
the schema *did* know was reachable — a client could post an event already
claiming 400 RSVPs, a lost-item report pre-marked `resolved`, or a want that
never expires.

`validators/community.validator.js` is now the allow-list, applied on all
four POST routes. Server-owned fields (`status`, `rsvpCount`, `expiresAt`,
`userId`, `organizerId`) are deliberately absent, and `validate()` runs with
`stripUnknown`, so they are discarded before reaching the model.

Verified: injected `rsvpCount`, `status` and `expiresAt` are all ignored,
and bad input is now refused (event with no date, carpool with no contact,
lost-found with a bogus type, carpool asking for 99 seats) — 11 checks.

`ui/Toast.jsx` deleted — a one-line re-export of `sonner`'s toast that
nothing imported. Sonner is themed in `index.css`.

### Deal + review loop closed (2026-09-15)
Accepting an offer in a chat now opens a real Deal, and a closed deal can
be reviewed. These were the two dangling backends.

**`POST /deals/from-conversation` is a separate endpoint on purpose.**
`POST /deals` makes the *caller* the buyer — but the person accepting an
offer is the **seller**, so reusing it would have recorded the seller as the
buyer. The new endpoint derives both sides from the conversation (seller
from `listing.sellerId`, buyer from the other participant), so neither can
be spoofed, and only the seller may accept. It is **idempotent**: accepting
twice returns the same deal rather than opening a second one.

**`POST /reviews` was wide open.** It took `revieweeId`, `listingId` and
`type` straight off the request body, so anyone could post a review of
anyone, attached to a deal they had nothing to do with — on the one
mechanism the trust score is built from. Now: the caller must be a
participant, the deal must be `completed`, and reviewee/listing/type are all
**derived from the deal**. The validator no longer accepts those fields at
all. Duplicates return a clean 409 instead of hitting the unique index.

**`GET /reviews/mine`** added — reviews *written by* the caller.
`/users/:id/reviews` is the opposite direction (written *about* them), and
`MyDeals` needs this one to show "you reviewed this" instead of offering
the form a second time.

Verified end to end with three users (seller, buyer, uninvolved outsider):
18 checks covering listing → conversation → accept → code → confirmations →
review, plus every guard — buyer and outsider blocked from accepting,
review refused before the deal closed, outsider blocked from reviewing,
reviewee and type correctly derived, duplicate and spoofed-reviewee
attempts both refused, review landing on the seller's profile and in
`/reviews/mine`, and `dealsCompleted` incrementing.

### Community (built — Events, Lost & Found, Carpool, Wanted)
All four pages plus `EventCard`, `LostFoundCard` and `CarpoolCard`.

`CommunityShell` holds the frame they share — display headline with the
second half in crimson, narration line, one crimson post action, optional
filter row, grid, loading and empty states. **Use it for any new community
page**; four near-identical layouts maintained separately is exactly how
they drift apart.

Details worth keeping: the event date gets the slab treatment a price gets
on a listing (same shape, different fact); Lost vs Found is carried by the
word on the badge, not by colour alone; carpool seat counts read as a
number rather than a colour.

`/looking-for` existed as a route but **was not in the masthead** — added as
"Wanted", so there are no unreachable pages left.

`utils/formatDate.js` added: `formatDate`, `formatDateTime`, and
`whenRelative` ("Tomorrow", "In 3 days", "Already gone") — a date that has
passed must say so rather than looking upcoming.

Backends here were already properly scoped (ownership checks on delete and
resolve, populate in place), so no security fixes were needed. Verified all
four create paths, all four list/filter endpoints and event RSVP against the
live API — 9 checks, all passing. Events and Lost & Found post as multipart
because their routes run multer for optional images.

### `npm run check:ui` takes route arguments
`npm run check:ui -- events browse` — **leading slashes optional on
purpose**: Git Bash on Windows rewrites a bare `/browse` argument into
`C:/Program Files/browse` before the script sees it, so routes are
normalised.

### Profile, deals, saved, notifications (built)
`MyProfile` (tabbed: panels / notifications / reviews — **tab lives in the
URL** so the masthead bell can deep-link to it), `PublicProfile`,
`Settings`, `MyDeals`, `Saved`, and `NotificationList`.

`DealCard` renders the handshake: price agreed → seller shows a code →
buyer types it → both confirm → listing marked sold. The seller and buyer
each only ever see their own half of `VerifyCodeModal`.

`NotificationList` reads from the **server**, not the Redux slice — the
slice only holds what arrived live on this socket connection, so anything
from before the tab opened exists only server-side.

`StarRating` was using `amber-400` and `zinc`, a second accent the system
does not have. Filled stars are now ink; a rating is information, not an
action. Trust score is likewise a number plus an ink bar, never a
green/amber/red meter.

**Backend gaps closed while building this:**
- `GET /users/:id` and `GET /users/:id/listings` **did not exist**, so
  `ListingDetail`'s "See their other panels" link had nothing to load.
  Added, both public (a listing is viewable signed-out, so its author must
  be too), returning a narrow projection — never the whole user document,
  which carries phone, email, refreshToken and passwordHash.
- **Route order matters in `user.routes.js`:** every `/me` route must be
  declared before the `/:id` routes, or Express matches
  `/users/me/listings` against `/:id/listings` with `id === "me"` and the
  handler dies casting it to an ObjectId. Auth is applied per-route rather
  than with `router.use()` so the public routes can sit below. There is a
  regression test for this in the deal test script.
- `POST /users/:id/block` required **only a valid login**, so any student
  could block any other student. Now `requireRole('admin', 'moderator')`.
- **Deal endpoints had no ownership checks at all.** Any signed-in user
  could regenerate a stranger's verify code, mark their deal verified, or
  open a dispute on it. All now go through `findDealForParticipant`, and
  `generate-code` is seller-only. `POST /deals` also took `buyerId` from the
  request body, letting a caller open a deal in someone else's name — it is
  now `req.user._id`, and you cannot buy your own listing.
- `getMyDeals` and `getUserReviews` did not populate, so the UI would have
  rendered raw ObjectIds.

Verified end to end with three users (seller, buyer, uninvolved outsider):
17 checks covering the full handshake and every guard above, all passing —
outsider blocked from all three deal endpoints, buyer blocked from
generating the code, wrong code rejected, right code accepted, both
confirmations closing the deal and flipping the listing to sold.

### Chat (built — the core loop is complete)
`ChatPage` handles three entry points: `/chat`, `/chat?conversation=<id>`
(notification links) and `/chat?listing=<id>` ("Message the seller", which
finds-or-creates the thread then rewrites the URL so a refresh does not
create another).

`ChatWindow` is where the design system's **speech bubbles finally get
used** — first thing in the product to use them. Messages arrive two ways:
history over REST, live ones over the socket. **Sending also goes through
the socket**, so your own message comes back via `chat:message` rather than
being appended locally — one source of truth and no duplicate on echo. The
combined list is derived with `useMemo`, and `ChatPage` keys `ChatWindow` by
conversation id so switching threads remounts with clean state instead of
needing a reset effect.

Offers render as a **panel, not a bubble** — an offer is a decision the
other person must act on, not another remark in the thread.

**Backend gaps closed while building this:**
- `POST /chat/conversations` did not exist, so "Message the seller" had
  nothing to call. Added, and idempotent — clicking twice lands in the same
  thread.
- `sendMessage` and `markRead` **never checked participant membership**;
  anyone with a conversation id could post into a stranger's thread. Both
  now 403.
- The socket emitted to the conversation room only, so a participant who was
  not looking at the thread heard nothing. Now also creates a notification
  for the other participants.
- Conversation `listingId` populate gained `sellerId`, so "Accept offer"
  can tell who the seller is.

`useSocket` and `useNotifications` are now actually called (in `AppSession`
in `App.jsx`) — they existed but nothing invoked them.
**`useNotifications` is keyed on `isAuthenticated` deliberately:** the socket
does not exist on first mount (the session restores asynchronously), so an
effect keyed on `[dispatch]` alone subscribed to a null socket and never
fired.

Verified with two real browsers, two real users, isolated cookie jars: buyer
opened a listing, messaged the seller, and **the seller received the next
message live without reloading**. The masthead bell showed the count.

### Rate limits (raised 2026-09-14)
The global limiter was **100 requests per 15 minutes across every endpoint**,
and one page load fires roughly four (session check, listings, conversations,
saved). Real browsing hit 429s — seen during the chat test.

Now 600/15min general, plus a separate **20/15min bucket on the credential
endpoints** (`login`, `register`, `send-otp`, `verify-otp`) with
`skipSuccessfulRequests`, so failed guesses are what count and a normal
sign-in is never affected. Previously login shared the general bucket, which
meant 100 password guesses per window.

Note it is per IP — a hostel behind one NAT shares a bucket.

### Server: port-in-use message
`server.listen()` reports failure by emitting `'error'`, not by rejecting, so
`start().catch()` never saw it and a busy port crashed with a raw EADDRINUSE
stack trace. Now prints which port is taken and what to do.

### Session survives a refresh (fixed 2026-09-14)
The access token lives in an httpOnly cookie, which JS cannot read, and
Redux is memory-only — so **every page refresh made a signed-in user look
signed out**: masthead showed "Sign in", the sidebar's YOURS section
vanished, and protected routes bounced to /login even though the session
cookie was still valid.

Fix: `hooks/useSessionRestore.js` asks `GET /users/me` on boot and restores
the user. `authSlice` gained a `ready` flag (set by `setCredentials`,
`sessionChecked` or `logout`), and **`ProtectedRoute` waits for `ready`
before redirecting** — without that, refreshing a protected page throws you
to /login in the instant before the session is restored.

Two 401s on an anonymous page load (`/users/me`, then the interceptor's
`refresh-token`) are expected and harmless — that is just "nobody is signed
in". The refresh attempt is wanted, because it restores a session whose
access token expired but whose refresh token is still good.

### Photos are never filtered (decided 2026-09-14)
`.art.photo img` had `grayscale(1) contrast(1.22) brightness(1.02)` and
`mix-blend-mode: multiply`, printing user photos onto the halftone screen.
Removed at Ansh's call: **a buyer cannot judge an item's real colour or
condition through it, and a photo that misrepresents the goods is a trust
problem.** Trust outranks the aesthetic.

Photos, avatars and ImagePicker previews now show true to life. The theme
still frames them — inked panel edge, price slab, condition badge — and the
halftone screen shows for placeholders. **Do not reintroduce a filter**, not
even a subtle contrast bump. Recorded in `docs/design-system.md` §5 and §10.

### Bug: invisible panels (fixed 2026-09-14) — read this before touching Panel
Home and Browse rendered the masthead, sidebar and hero but **no listing
cards**, despite the cards being in the DOM with correct size, opacity and
text. `npm run build` and `npm run lint` both passed.

Cause: `ListingCard` renders `<Panel as={Link}>`, which produces an `<a>` —
**`display: inline` by default**. GSAP clips that wrapper with `clip-path`,
and clip-path on an inline element clips against the inline box rather than
the block children, erasing the whole card. The hero survived because its
wrapper is a plain `<div>`.

Fix: `Panel` now always puts `block` on its wrapper. Do not remove it, and
be wary of any `as=` that is inline by default.

### UI checking — `npm run check:ui`
`client/scripts/check-ui.cjs` drives the app in headless Chrome (via
`puppeteer-core` + whatever Chrome/Edge is installed — no browser download)
and reports what actually paints, plus console errors and failed requests.
Screenshots go to `client/.ui-check/` (gitignored).

```
cd server && npm run dev      # both servers must be running
cd client && npm run dev
cd client && npm run check:ui
```

It specifically flags panels that are invisible while present — zero-sized,
`opacity: 0`, clipped to `inset(… 100% …)`, or clip-path on an inline box.
Confirmed it catches the bug above: reverting the `block` fix makes it
report "2 invisible panel(s)" on / and /browse.

**Build and lint cannot see runtime CSS. Run this after UI work.**

### Wordmark
COLLEGE OLX is deliberately the loudest thing in any masthead: `COLLEGE` in
Bangers with a hard crimson offset behind it (zero blur — it reads as a
misregistered second print pass, not a shadow), and `OLX` stamped into a
rotated crimson slab with an ink border and hard offset. It presses on hover
and active like a Button. It does not break the one-crimson-per-region rule
because the logo *is* that region's crimson — do not put another crimson
element beside it in the masthead.

### Plumbing
- `utils/apiError.js` — `apiErrorMessage(err, fallback)`. Use it for every
  API error toast. When there is no `err.response` the request never reached
  the server, and the old fallbacks implied the user's input was wrong; this
  says so plainly instead (and in dev names the likely cause).
- `utils/validateCollegeEmail.js` — now exports `COLLEGE_DOMAINS`,
  `EMAIL_PLACEHOLDER` and `DOMAIN_ERROR` so the domain error prints inline
- `client/.env` + `.env.example` — added `VITE_COLLEGE_EMAIL_DOMAINS`
  (**keep in sync with the server's `COLLEGE_EMAIL_DOMAINS`**; currently
  `pec.edu.in`)

### The auth splash
The left side is built on one idea — **the page is being printed** — so every
moving part is something a press does badly: two halftone plates drifting out
of register, the press light raking across, crimson impact lines striking in,
the Bangers lettering dragged on line by line, the caption stamped last, and a
montage of hostel-clearout items that wipes in and then breathes. Pointer
parallax runs by depth on fine pointers only. Narration advances a beat every
4.6s. All of it collapses to the final frame under reduced motion.

**Timeline positions are absolute seconds, not relative offsets**, and that is
deliberate: the copy must be readable fast. The headline starts at 0.28s and
has landed by ~0.85s, the blurb by ~1.0s; everything decorative (plates,
impact lines, montage) is scheduled around that and never in front of it. If
you add a step, give it an absolute position too — a relative `'-=…'` offset
will silently push the copy later as the sequence grows.

`headline` is now an **array of lines** (`['Prove you’re', <em>one of us</em>]`)
so each line can be tweened separately — the old single-JSX form is gone from
all four auth screens.

Verified with `npm run build` and `npm run lint` — both clean, and every module
transforms over the dev server. **The splash has not been seen in a browser** —
no headless browser in this environment. Worth an eyeball before building on it.


### Server boot (fixed 2026-09-14 — worth knowing)
`server.js` used to `await Promise.all([...job schedulers])` **before**
`server.listen()`. The Bull schedulers sit on Redis, Bull retries forever
instead of rejecting, so an unreachable Redis hung the boot permanently: the
API never opened port 5000 and every browser request failed with no response
at all. The symptom was a generic "That did not go through" on register, which
looked like a validation problem and was not.

Now: `connectDB()` is still awaited (it IS on the request path), `listen()`
happens straight after, and the job queues are scheduled in the background
where a Redis outage cannot take the API down. `config/redis.js` throttles the
retry spam to one prominent first error plus a reminder each minute.

**Redis is intermittent.** The free instance at
`digestion-dad-arithmetic-46430.db.redis.io` connects fine one minute and
refuses the next — observed repeatedly on 2026-09-14. The API and everything
else keep working; the only request-path dependency is the phone OTP, which
stores the code under `otp:<phone>` for 600s. So when Redis is down, phone
verification fails *even with the mock SMS*, because the mock still writes
the code to Redis. If this keeps up, either move to a more reliable Redis or
give the OTP an in-memory fallback for development.

### Phone OTP runs mocked (no Twilio)
Twilio is paid, so `services/sms.service.js` mocks the SMS when Twilio is not
configured: it prints the code in a box on the server console and returns it
as `data.devOtp`, which `VerifyPhone` shows on screen. A real account SID
starts with `AC` — that's how "configured" is detected.

**Production never mocks.** With `NODE_ENV=production` and no Twilio, the
service throws a 503 rather than silently accepting unverifiable numbers, and
`devOtp` is gated a second time on `NODE_ENV` so a live code can't leak.
Verified end to end: mocked code verifies, a wrong code still 400s.

### Services configured (2026-09-14) — all verified live
| Service | State |
|---|---|
| MongoDB Atlas | working — `campus-connect` |
| Cloudinary | working — cloud `firstset`; full upload path tested end to end |
| Email (Nodemailer) | working — Gmail app password, **port 587/STARTTLS** |
| Phone OTP | mocked (Twilio deliberately skipped — paid) |
| Redis | intermittent, see above |
| OpenAI | **not needed** — `services/ai.service.js` is imported by nothing |

`email.service.js` no longer uses `service: 'gmail'`, which defaults to port
465. Port 465 was blocked outbound and failed as `ETIMEDOUT` at connect —
before auth — which reads like bad credentials but isn't. Explicit
`smtp.gmail.com:587` + STARTTLS, overridable via `SMTP_HOST` / `SMTP_PORT`.

Gmail app passwords are displayed in four spaced groups; the spaces must be
stripped before they go in `.env`.

### Admin panel: shell + login + moderation (2026-09-15)
`/admin` was 30 of 33 files as 4-line stubs — a build, not a restyle. Built
in the recommended order: shell + login, then moderation (the part with
real consequences), then stopped.

**Foundation ported from `/client` by hand** — there is no shared package
between the two apps, so `tailwind.config.js`, `index.css`, `lib/motion.js`
and the UI primitives (`Panel`, `Button`, `Input`/`Textarea`/`Field`/
`fieldStyles`, `Badge`, `Avatar`, `Modal`, `Skeleton`, `Wordmark`,
`PriceSlab`) are copied, not imported. Keep both in sync by hand when the
system itself changes. `gsap`, `lucide-react`, `@tanstack/react-query` and
`socket.io-client` were missing from `admin/package.json` and are now
installed.

**Auth reworked to match `/client`'s pattern, not the scaffold's.** The
stub `adminApi.js`/`adminAuthSlice` stored a Bearer token in Redux, but
`verifyAccessToken` on the server reads the **httpOnly cookie** the same
way `/client` does — there is no separate admin login endpoint, `AdminLogin`
posts to the same `/auth/login`. Reworked to mirror `/client` exactly:
`adminAuthSlice` gained a `ready` flag, `useAdminSessionRestore` asks
`GET /users/me` on boot, and `AdminProtectedRoute` waits for `ready` before
redirecting — same reasoning as `client/src/hooks/useSessionRestore.js`.

**A student session must not read as signed in here.** `useAdminSessionRestore`
only dispatches credentials when the restored user's role is `admin` or
`moderator`; a student's valid session cookie is simply left unauthenticated
in `adminAuth`, so `AdminProtectedRoute` sends them to `/login`.
`AdminLogin` does the same check after a successful login — the cookie gets
set either way (the login call succeeded), but credentials are only
dispatched for admin/moderator, so a student's session never becomes usable
here even though it is valid on `/client`. Verified: a student login shows
"This account does not have admin access." and stays on `/login`.

`AdminSidebar` is the one permanently-dark region (mirrors the client
masthead being a fixture, not a Panel) — Wordmark, role badge, nav, the
signed-in admin, sign out. `AdminNavbar` is per-page (title/blurb/actions),
not global chrome, so pages own their own heading rather than threading it
through context.

**`PendingListings`** (`GET /admin/listings?status=pending`) is the reason
the panel exists first: every listing here has `scamScore >= 70` — the only
way `status` becomes `'pending'` (see `listing.controller.js` `create` and
`utils/scamScore.js`) — and is invisible to everyone, including its own
seller, until approved or rejected here. Cards mirror `ListingCard`'s
layout but the corner badge is the scam score, not the condition, because
that is the fact this screen exists to show. Approve is a plain PATCH;
Reject opens a modal for a reason (`rejectionReason`, shown to the seller).

**`ReportQueue`** (`GET /admin/reports?status=open`) resolves or dismisses
a report with an optional note. `targetId` is not populated server-side (a
report can point at a listing, a user or a message — three different
collections), so it prints as a plain id rather than faking a link that
might be wrong. **This queue is legitimately empty today** — `POST /reports`
works end to end, but nothing in `/client` calls it yet; no "Report this"
control exists on any page. Built to work correctly against the real
backend regardless, same as `PendingListings`.

**Dashboard** shows five real KPIs from `GET /admin/stats` — no chart, no
fabricated ticker. `RevenueChart`, `CategoryDonut` and `LiveStatsTicker`
are still stubs (see Next up); a dashboard with a fake chart is worse than
one with no chart.

Verified in a real browser with two throwaway accounts (one moderator, one
student) created directly in Mongo, plus a real report submitted through
`POST /reports` and two listings seeded with `scamScore >= 70` (the public
create flow currently tops out around 55 without a `categoryAvgPrice`, so
this heuristic rarely fires on its own — worth knowing, not fixed here):
unauthenticated `/` redirects to `/login`; a student login is refused;
moderator login lands on the dashboard with real stats; the session
survives a reload (cookie-based, not memory); Pending listings renders both
seeded cards with correct scam scores, Approve removes one, Reject with a
reason removes the other and returns the queue to its empty state; Reports
renders the seeded report and Resolve-with-a-note empties the queue; sign
out returns to `/login` and the protected route redirects again afterward.
15 checks, all passing, zero console errors. All test data removed
afterward. Screenshots in `admin/.ui-check/` (gitignored, same convention
as `client/.ui-check/`).

`useAdminSocket` was left correct (cookie session, `withCredentials`, no
Bearer token) but **not wired up** — nothing in this build needs it; it is
there for whoever builds the dashboard ticker next.

### Admin panel: the remaining pages + delete user (2026-09-15)
Users, All listings, Deals, Categories, Events, Broadcast and Logs are now
built, so nothing in the sidebar is a placeholder any more.

**`DataTable` has no table library.** The installed `@tanstack/react-table`
is a version whose API is a rewrite — `createTableHook`, `constructTable`,
feature objects — with none of the `useReactTable` / `getCoreRowModel()`
surface the original stub was written against; the build failed outright
("not exported by react-table"). It is now a plain table taking
`{ key, header, render, sortable, sortValue }` columns, with search and
pagination driven by the caller (every admin list endpoint paginates
server-side). The dependency was removed from `package.json`.

**Backend gaps closed for these pages:**
- `GET /admin/users/:id` — new. The public `/users/:id` withholds email,
  phone, role and isBlocked, which is exactly what a detail page needs.
- `GET /admin/listings` gained an optional `sellerId`, so UserDetail can
  show *everything* one seller posted. The public
  `/users/:id/listings` only returns active/sold — right for a stranger,
  wrong for an admin reviewing someone's history.
- `GET /admin/deals` — did not exist at all; AllDeals had nothing to call.
  Optional `userId` filters by either side, so UserDetail reuses it.
- `GET /admin/community/events` + `DELETE /admin/community/events/:id` —
  the student-side delete is organiser-scoped ("call it off" on your own
  event); the admin one has no such check, which is the entire point.
- `POST /admin/categories` spread `req.body` into `Category.create`
  unvalidated, the same gap fixed earlier for the community handlers. It
  now goes through `createCategorySchema` in `validators/admin.validator.js`.

**`DELETE /admin/users/:id` — the destructive one.** Removes the account
and everything of theirs the student site would keep rendering: listings,
deals, offers, reviews (both written and received), conversations and their
messages, saved items, saved searches, community posts, events,
notifications, reports. It also clears other people's saves that pointed at
the deleted listings, so nothing dangles.

Three guards, and they matter: it is **admin-only** (a moderator can ban,
which is the recoverable version), it **refuses to delete you**, and it
**refuses to delete another admin**. The UI puts it at the bottom of
UserDetail behind a modal that only enables the button once you type the
account's full college email — deliberately *not* a button in the user
table, because a destructive action one stray click away from a list of
rows is exactly how the wrong record gets deleted (see below). Every
deletion is written to the log with the admin's email and the counts.

**Shared records go with it**, and the modal says so: a conversation or a
deal belongs to two people, so deleting one side removes the other side's
copy. There is no version of "delete all their data" that leaves half a
chat behind.

**The sidebar is `sticky top-0`.** It is navigation, so it stays put while
the page scrolls; without it the whole rail scrolled away and you had to
scroll back up to change page.

**The Logs page strips ANSI escapes.** morgan's `dev` format colours its
output and winston writes the line to the file verbatim — invisible in a
terminal, litter in HTML (`[0mGET /api/v1/listings [36m304[0m`).

Verified in a real browser: sticky measured from the live DOM after
scrolling 900px (sidebar and masthead both still at viewport top); a
purpose-built throwaway account owning a listing, a chat, a wanted post, a
carpool and saved items was deleted through the UI and every one of those
records confirmed gone from the database, **with a check that it did not
over-reach** (the other participant's own listings and account untouched);
the confirm button stayed disabled until the typed email matched exactly;
a moderator sees Ban but no delete control at all; category creation works
as admin and is correctly refused (403) as a moderator.

**A real event was destroyed during this round's testing.** A verification
script clicked "the first Cancel button" on the Events page; events sort
soonest-first, seeded demo events interleaved with real ones, and on a
re-run it hit a real user's event (3 RSVPs) instead of a demo one.
`DELETE` there has no undo and the RSVPs were unrecoverable. **Never target
records by row position in a test against a database that holds real data**
— match on an exact identifier the test itself created.

### Demo students deleted (2026-09-19)
The six demo students below, and everything tied to them (9 listings, 4
conversations, 2 messages, 3 deals, 7 notifications, 4 reports and their 2
events), were deleted from the live database before the first deploy. Every
deleted document was written first to
`E:\collegeolx-backups\demo-students-2026-09-19.json` (Extended JSON, outside
the repo), so it can be restored. `moderator.demo@pec.edu.in` was **kept** on
purpose. `Test Student` and `Reset Test` (resettest@example.invalid) are
leftover test accounts that were not part of this and are still there.

### Demo content lives in the database on purpose (2026-09-15) — superseded above
Six demo students (Priya Sharma, Rohan Mehta, Ananya Iyer, Karan Singh,
Simran Kaur, Vikram Rao — all `@pec.edu.in`), their
listings, two events, two open reports, two scam-flagged pending listings
and four deals (one completed through the real handshake, the rest seeded)
were created so the admin lists and the student site are not empty. **This
is not test data to clean up** — it was left deliberately.

Two things about it worth knowing:
- Real accounts already in the database (Ansh, Gopal, Pulkit, prithvi) were
  never posted-as or modified. All demo content belongs to demo accounts.
- `moderator.demo@pec.edu.in` is a **moderator** account kept for signing
  into the panel — it is the only way to exercise the moderator role, which
  is genuinely narrower than admin. It was briefly promoted to admin to
  verify the admin-only paths and put back.

**Every one of these shared the same password until 2026-09-16.** They have
been rotated to random ones; the demo students' are discardable (nothing
needs to sign in as them) and the moderator's was handed to the project
owner. No password is written down in this repo any more — run
`npm run preflight` to check that stays true.

### "Report this" on the client — the moderation loop is closed (2026-09-15)
`POST /reports` and the admin queue had both worked for a while, but
nothing in `/client` ever called it, so the queue only ever held seeded
rows. It is now reachable from a listing (in the seller panel, under the
safety line) and from a public profile.

`report/ReportButton` owns the trigger and `report/ReportModal` the form;
one modal serves all three target types and only the reason list changes.
**Reasons are a fixed list, not free text** — a moderator triaging a queue
needs to sort at a glance, and "scam" typed eleven ways does not. The free
text is the second field. The trigger is `variant="link"`: reporting is
secondary and must not compete with the one crimson action on the screen.
It hides when signed out (the endpoint is authenticated, so the modal would
only end in a 401) and on your own listing.

**Backend gaps closed:**
- `POST /reports` spread `req.body` into `Report.create` unvalidated — the
  same gap fixed earlier for the community handlers, but on the one queue
  moderators are meant to trust: a client could file a report that arrived
  pre-`resolved`, carrying its own `adminNote` and a `resolvedBy` pointing
  at anyone. `validators/report.validator.js` is now the allow-list.
- **You cannot report yourself**, and reports are **idempotent per open
  case**: reporting the same thing again while the first is still open
  returns the original (200) instead of putting a duplicate in front of a
  moderator. The UI says "you have already reported this" on that path.
- `GET /admin/reports` now resolves `targetId` to a label. It can point at a
  listing, a user or a message, so no single populate reaches it — one
  query per type, then a lookup. **A bare ObjectId made the queue
  unactionable**: a moderator could not tell what had been reported. A null
  label means the target is already deleted, which the row says outright.

Verified end to end in real browsers: a student reports someone else's
listing and lands in the moderator's queue with their own words attached;
the reason is required; a second report says "already reported" and creates
nothing (confirmed at the API — exactly one row); the control is absent on
your own listing and present on a public profile; the queue names the
listing rather than printing an id.

### Reporting a chat message (2026-09-15)
The third target type is now reachable: a small flag in the meta row under
any **incoming** bubble (offers included), opening the same `ReportModal`
with `targetType: 'message'`.

Two deliberate choices in `MessageBubble`:
- **Rendered at low contrast, not hidden until hover.** A control that only
  exists on hover cannot be found on a touch screen, which is where most of
  this app is read.
- **26px, under the 46px button floor.** One per message in a dense list;
  at full size it would shout louder than the messages themselves. The
  chat surface already has sub-floor icon chrome (36px back, 42px send).

The admin queue quotes the reported message, so a moderator can read what
was actually said rather than chasing an id.

Verified with two demo students: seller sends a "pay me on UPI first"
message, the recipient reports it, exactly one flag renders (none on your
own message), the modal offers *message* reasons rather than listing ones,
and the moderator's queue shows it typed `MESSAGE` with the text quoted —
12 checks, no console errors.

### Categories are one list now (2026-09-15)
`client/src/constants/categories.js` is **deleted**. Browse filters, the
sell form, the Wanted chips and the home sidebar all read the `Category`
collection through `hooks/useCategories.js` → `GET /categories` (which
already existed, already filtered to `isActive` and sorted by `order` — no
backend work was needed at all).

Before this there were two lists free to disagree, and the one an admin
could actually edit was the one students never saw. The hook returns an
array rather than a loading state: categories are chrome, not page content,
so an empty filter row for one moment beats threading `isLoading` through
four components. `staleTime` is 30 minutes — they change about once a term.

Keys moved from `cat.id` to `cat.slug`: the Mongoose documents have `_id`
and no `id` virtual in JSON, and the slug is unique anyway.

Also fixed: `CategoryManager` set a new category's `order` to
`categories.length`, which collides the moment anything has been deleted —
"Musical Instruments" had landed on the same order as "Other". It is now
one past the highest.

Verified: "Musical Instruments" — created through the admin panel, never
present in the old hardcoded file — now shows in the home sidebar, the
browse filter, the sell form and on Wanted; then a brand new category made
in the panel appeared to a student in a fresh browser context, with a
non-colliding order. 11 checks.

### Forgot password (2026-09-15)
`POST /auth/forgot-password` and `POST /auth/reset-password`, with
`/forgot-password` and `/reset-password` on the client and a link from the
sign-in screen. Anyone locked out previously had no route back in at all.

**The token is not a JWT**, unlike email verification. A JWT cannot be
invalidated once issued, so a used reset link would keep working until it
expired — and reset links get forwarded, left in inboxes and shared
devices. Instead: 32 random bytes, emailed raw, with only its **SHA-256
stored** on the user (`passwordResetToken`/`passwordResetExpires`, both
`select: false`). A leaked database therefore yields no working links. One
hour, single use.

**The endpoint answers identically whether or not the account exists** —
otherwise it becomes a way to enumerate who is registered, one address at a
time. That includes when the email send *fails*: the error is logged and
the same 200 goes back. (Note `register` still leaks existence via its 409;
worth revisiting, but changing it would hurt a legitimate signup.)

**Resetting clears `refreshToken`**, ending every other session. If someone
else had got in with the old password, the reset is exactly the moment they
should be thrown out.

**`passwordResetLimiter` is new and deliberately different from
`authLimiter`.** `authLimiter` skips *successful* requests, which is right
for login (failed guesses are what matter) and wrong here: for "email me a
link", the successful request is the abusable one — without it, anyone
could point this at a classmate's address and fill their inbox. Five an
hour, counting everything.

Verified 24 checks across the API and a real browser: identical answers for
known and unknown addresses, a hash of the right length stored with a
future expiry, garbage/expired/malformed tokens and short passwords all
refused, the no-token page as its own dead end, mismatched confirmation
caught client-side, and after a real reset through the form — old password
dead, new one works, token cleared, the link refused on reuse, other
session ended. The test account used `example.com` (RFC 2606) so no mail
was sent to the college's real mail server.

### Account suspended screen (2026-09-15)
A blocked account used to get a bare 403 under the password field, and —
worse — anyone blocked *while signed in* just watched the app break page by
page, since `verifyAccessToken` 403s every authenticated request.

**`ApiError.withCode()` is new**, and errorHandler passes `code` through
when set. Both blocked paths (login, and the access-token middleware) now
tag `ACCOUNT_BLOCKED`. The client branches on the **code, not the message**
— a 403 from a moderator-only route is an ordinary "not for you" and must
not sign anyone out, and matching on wording would break the first time
someone rephrased it. Attach a code only where a client genuinely has to
tell two same-status errors apart.

`pages/auth/Suspended.jsx` (crimson splash, "You are off the page for now")
is reached from the login handler and from the API interceptor, which
clears the session and redirects on any ACCOUNT_BLOCKED response.

**The copy only claims what the server actually does.** A first draft said
listings were hidden and nobody could message them — neither is true:
blocking sets a flag on the User and nothing filters that seller's listings
or stops someone opening a thread with them. It now says listings stay up
and you cannot answer anyone about them, which is the truth (see Next up —
that gap is worth closing).

There is also **no reason recorded against a ban** — `isBlocked` is a
boolean and the admin Ban button collects nothing — so the screen does not
promise an appeals process that does not exist.

Verified 13 checks: a wrong password stays an untagged 401, a blocked
account is a tagged 403, signing in while suspended lands on the screen,
a student hitting an admin route gets a plain 403 and is *not* thrown out,
and a session blocked mid-use is redirected on its next page.

### A ban now actually takes someone off the page (2026-09-16)
Blocking used to set `isBlocked` and nothing else. The suspended screen said
so honestly, which was the tell: their listings stayed in browse and search,
their community posts and events stayed up, buyers could open threads that
would never be answered, and their public profile was still browsable. A ban
that leaves the shopfront open is not a ban.

`utils/blockedUsers.js` (`getBlockedUserIds` / `excludeBlocked`) is the one
place that answers "who is suspended". It is **deliberately a live query,
not a cache** — a moderator bans because something is happening *now*, and
content lingering for even a cache window is the wrong failure. `User` gained
a **partial index** on `isBlocked` (`partialFilterExpression: { isBlocked:
true }`), so it indexes only the handful of suspended rows rather than every
row under a low-cardinality boolean.

Applied to: `GET /listings` (browse and search), `GET /listings/:id` (hiding
from the grid but serving the direct link would just move the problem),
`getSimilar`, all four community lists, `GET /users/:id` and
`/users/:id/listings` (404, not 403 — whether they exist is nobody's
business either), and `POST /chat/conversations`, which now refuses to open
a thread with a suspended account.

**`banReason` is new.** Optional — a moderator dealing with an obvious
spammer should not have to write an essay — but with nothing recorded,
nobody could ever be told why. The admin Ban button now opens a modal that
explains what a suspension does and takes the reason; unbanning clears it,
so a stale explanation cannot resurface against the next ban. It is shown
back to the moderator on the user's page, and to the suspended person on
their way out. `ApiError.withCode(code, details)` carries it on the login
403.

**A bug in my own wiring, found by testing:** the API interceptor's
ACCOUNT_BLOCKED redirect fired on the *login* request too, and its hard
`window.location.assign` beat the login page — throwing away the router
state carrying the reason. The interceptor now skips `/auth/login`, which is
the login screen's own business; everywhere else is still the mid-session
case it was written for.

Verified 25 checks on the data (every surface visible before, gone after,
restored on unban, thread refused, reason returned on login) and 12 more
through both UIs (the ban modal, the reason shown back to the moderator and
to the student, unban clearing it, and the mid-session redirect still
working). All test content removed afterwards.

### The dashboard has real figures, and they move (2026-09-16)

The last three stubs in `/admin` are gone. Everything on the dashboard is a
real query against the database; nothing is sample data.

**Two new endpoints.** `GET /admin/stats/activity?days=30` (clamped 7–90)
returns one bucket per day of listings posted, deals closed, people joined
and reports filed. `GET /admin/stats/categories` returns active listings
grouped by category. Both are admin-or-moderator like the rest of `/admin`.

Three decisions inside the series worth knowing:

- **Empty days are returned as zeros, not omitted.** A series that skips
  quiet days draws a straight line across them, which reads as steady
  activity rather than as silence.
- **Days are bucketed in `Asia/Kolkata`, not UTC.** One campus, one
  timezone; UTC bucketing would file everything before 5:30 a.m. under the
  previous day and make "today" wrong every morning.
- **Deals are counted by `updatedAt`.** `Deal` has no `completedAt`, and
  nothing mutates a deal once it is completed, so `updatedAt` is the moment
  it closed. Add a real field if deals ever become editable after the fact.

**The ticker is genuinely live, not polled.** Admin and moderator sockets
now join an `admins` room on connect, and `emitAdminActivity` fires from the
four places that matter: a listing created, a deal completing (both confirm
paths), a report filed, an account registered. Emits are fire-and-forget —
a dropped tick is one stale figure on one screen and must never fail the
student's request that caused it.

The tick is folded into the **cached activity series**, not into a counter
of its own, so the chart and the ticker read the same number and cannot
drift apart; a refetch then silently corrects anything missed while
disconnected. A separate tally would have to be reconciled against every
refetch and would double-count the moment it got that wrong. The KPI cards
and the donut are invalidated on a tick rather than patched, because a tick
says *what* happened, not which category it was filed under.

The strip seeds from today's bucket. Without that it would open every
afternoon claiming nothing had happened all day, since a socket only knows
what happened after it connected. When the socket is down it says "Today so
far" instead of "Live today" rather than implying it is watching.

**Charts are hand-rolled SVG; `recharts` was removed.** It was in
`package.json` and the original stubs imported it, but its palette, its
rounded tooltips and its own animation engine are all things this system
forbids, so every default would have been overridden. A line chart is a
polyline through scaled points. The donut tells slices apart the way a
printed comic does — solid plates from the palette, then halftone screens
for the tail — because there is only one accent colour to spend. Legend
swatches take the slice's own fill, pattern included, so they cannot drift.

`RevenueChart` was **renamed to `ActivityChart`**: there is no revenue in
this product, and a component named for money that plots listing counts is
a lie waiting to mislead someone.

**Two fixes found by testing, not by reading:**

- `useAdminSocket` returned a **ref**, so a consumer read `null` on mount
  and never re-rendered when the socket arrived. It holds state now.
- The draw-on animation re-ran on **every background refetch**, blanking the
  line for the length of its delay each time — and a live tick refreshes
  that data every time anything is posted. It now draws on first paint and
  on a range change only.

**One hole closed while in there.** Sockets authenticated once and then
lived on their own, so a suspended account kept a live socket and could
still send chat messages through it, never touching the HTTP middleware
that would have refused them. The socket handshake now reads `isBlocked`
and refuses. This is part of the ban work above, which had claimed more
than it delivered.

`drawIn` was added to the motion vocabulary in **both** copies of
`lib/motion.js`, keeping them byte-identical as the sync rule requires.

Verified in a real browser: 21 checks on the rendered dashboard (both charts
drawn, ink and crimson only, halftone fills present, 7/30/90 switching and
refetching, hover readout, legend matching the slices, no console errors
once signed in), run three times to confirm it was stable and not lucky,
plus 12 live checks — a report, a registration and a listing created through
the API while the dashboard sat open, each moving the right counter and
leaving the others alone, with the ink line rising on the listing. Test
artefacts were deleted by id afterwards; the demo content is untouched.

### A deal now tells the other person it is their turn (2026-09-16)

Accepting an offer wrote the deal, flipped `conversation.dealStatus` and
emitted `deal:agreed` **to the conversation room** — which means the buyer
only found out if they happened to have that thread open. Nothing else in
the handshake said anything either, so a deal could sit half-confirmed with
neither side knowing it was waiting on them.

Every step now notifies whoever has to act next, through the existing
`createNotification` (which also pushes over the socket, so it arrives live):

- **Offer accepted** → the buyer, naming the price and what to do next. Says
  "to rent" when the listing is a rental.
- **Code verified** at the meetup → the other participant.
- **One side confirms** → the other, to confirm from their end.
- **Both confirmed** → both, pointed at leaving a review.

Two details worth keeping: the accept notification is guarded on the deal
being **newly created**, because that endpoint is deliberately idempotent
and a seller pressing accept twice must not notify twice. And none of these
are awaited into the response or allowed to throw — failing to tell someone
their offer was accepted is bad, failing their whole request over it is
worse.

`buyerConfirm` and `sellerConfirm` were near-identical and were about to
gain another dozen duplicated lines, so the completion side effects live in
one `applyConfirmation` now and cannot drift apart.

### Renting (2026-09-16)

Students wanted to hire things, not only buy them. A listing is now either
**for sale or for rent** — deliberately not both: a listing that was either
would have to carry two prices and answer "which one is this deal for?" at
every step of the handshake.

- `listingType` ('sale' | 'rent'), `rentPeriod` ('day' | 'week' | 'month')
  and `securityDeposit` on `Listing`. **`price` doubles as the rate**, which
  keeps sorting, price filters, the scam score and the deal's `finalPrice`
  all on one field instead of forking every one of them.
- `rentPeriod` is **required on a rental and forbidden on a sale**, so a sale
  listing can never carry a stray "per month" that the UI would then print.
- A new **`rented`** status. A completed hire marks the item `rented`, not
  `sold` — a rental comes back, and marking it sold would take it off the
  page for good. The owner puts it back with the existing `relist` endpoint,
  which had never been wired to anything in `/client` until now.
- `GET /listings?listingType=sale|rent`. Asking for sales matches
  `{ $ne: 'rent' }` rather than `'sale'`, because every listing created
  before this feature existed has no `listingType` at all.

On the client: a sale/rent switch in the sell form (with the rate, period and
deposit fields appearing with it), a "For rent" flag and `₹120/DAY` slab on
the card, deposit and handover on the detail page, and a buying/renting
filter at the top of the browse rail — first, because "I only want to rent"
rules out more of the page than any other filter. `formatRate` lives in
`utils/formatPrice.js` so the slab, card and detail page cannot word a rate
differently. The post page's headline follows the switch too: leaving it on
"SELL SOMETHING" above a form asking for a daily rate was the page
contradicting itself.

**`updateListingSchema` now requires `listingType`.** Left optional, an edit
to any other field would strip a rental's period and deposit and silently
turn it into a sale. `ListingForm` is the only caller that PATCHes a listing
body, and it always sends it.

Verified 18 checks against the API with two throwaway accounts — a rental
created, refused without a period, found under "to rent" and absent under
"to buy", a thread opened, the offer accepted, the buyer notified exactly
once (and not twice on a second accept), the code verified, each
confirmation notifying the other side, the item marked `rented` rather than
`sold`, and relisting returning it to `active`. Then 21 more in a real
browser across the sell form, the detail page and browse, plus the headline.
All throwaway accounts and their content deleted afterwards.

### Rentals have a clock now (2026-09-16)

Renting shipped with no notion of when anything was due back. Both sides
agreed "how long" in a chat message and nothing recorded it — no date, no
reminder, no way to see what was late. Closing that:

- **`rentalDays` is settled at accept.** The owner is asked how many periods
  before the deal opens, counted in the listing's own period, so "2" on a
  per-week listing is a fortnight. A hire cannot be accepted without it —
  otherwise nothing downstream can say whether an item is late.
- **`dueAt` is set at the handover, not at the agreement.** The clock a
  renter has in mind starts when the thing is actually in their hands, and
  the meetup can be days after the deal was struck.
- **`returnedAt` and `PATCH /deals/:id/returned`** — owner-only, and the one
  action that ends a hire: it stops the clock, puts the listing back on the
  page and tells the renter. Done separately, the deal kept reading "out"
  after the owner had already relisted the thing. It only reopens a listing
  still sitting at `rented`, so a sale, a deletion or a second hire in the
  meantime is not undone.
- **A daily job at 9am** (`rentalDue`, same Bull pattern as the others)
  sends one "due tomorrow" to the renter and, once overdue, one notice to
  **both** — the renter may have forgotten, and only the owner can chase it.
  Each is stamped on the deal so it fires once per milestone: a reminder
  repeated every morning gets muted, and then the one that matters is muted
  too.

The logic lives in `services/rentalDue.service.js`, not the job file. The job
constructs a Bull queue at import, which opens a Redis connection and keeps
the process alive — that made the check impossible to run from a test without
standing up a queue, which is how the split got found.

Copy that would otherwise have lied: a completed hire says **"The hire has
started"**, not "Deal closed"; the deal card badge reads **"Out on hire"**,
not "Done and dusted"; and the review prompt is withheld until the item is
actually back, since rating a deal that has not finished makes no sense.
Overdue takes the card's single crimson hit — the caption stays paper and the
return button goes ink, because three crimson elements in one card stop
reading as alarm.

Verified 23 checks against the API and the job (length required at accept,
two weeks becoming 14 days, no due date before handover, the clock starting
at handover, the job silent mid-hire, one nudge the day before to the renter
only, not repeating on a second run, overdue reaching both sides, not
repeating either, the renter refused the return action, the owner allowed it,
the listing going straight back to `active`, a second return refused, and a
returned hire dropping out of the job) plus 17 in a real browser across the
accept prompt and the due / overdue / returned states. All throwaway accounts
removed, then a sweep confirmed nothing was left behind — which caught two
accounts from a run that had timed out earlier.

### The deposit says who is holding it (2026-09-16)

A rental's `securityDeposit` lived on the listing and went no further. The
deal never carried it, the meetup never mentioned it, and the return said
nothing — and the form's hint said it was "held", which reads as *held by
College OLX*. On a marketplace where every rupee moves between two students
in person, that is exactly the wrong thing to imply.

- **`Deal.securityDeposit`** is copied from the listing at accept, not read
  back later. The owner can edit the listing mid-hire; what matters
  afterwards is the figure the two of them agreed. Same reasoning as
  `finalPrice` living on the deal.
- It is now said at each point money moves, **from that person's side**: the
  accept prompt tells the owner to collect it, the handover notifications
  say "they are holding yours" / "you are holding theirs", the deal card
  prints it beside the price, and the return tells one to hand it back and
  the other to ask.
- **"College OLX never holds it"** appears on the listing and on the owner's
  deal card. A deposit is the one figure people assume a marketplace is
  keeping safe for them.
- A rental with no deposit says *"The owner is not asking for a deposit"*
  rather than inventing one.

Found while testing: the conversation's populated listing was missing
`securityDeposit`, so the accept prompt silently showed nothing. Populate
lists are easy to forget — `chat.controller.js` now selects the rental
fields alongside the rest.

Verified 17 checks end to end — the snapshot surviving a later edit to the
listing, both sides' wording at handover, the card, both sides' wording at
return, and a no-deposit rental staying silent.

### A Redis outage no longer kills the server (2026-09-16)

`server.js` states that background jobs must never stop the API from
serving, because none of them sit on a request path. That was not actually
true: Bull surfaces Redis problems as an `error` event on the queue, and
with no listener Node treats it as unhandled and exits. The hosted Redis hit
its connection cap mid-session and took the whole server down — not
hypothetically, it happened.

All four queues are now built by `jobs/queue.js`, which attaches `error` and
`failed` handlers. **Only `err.message` is logged, never the error object**:
an ioredis auth failure carries the failed command in its payload, and for
AUTH that means the Redis password. The crash had already written the
credential into a log file once.

Worth knowing: each Bull queue opens several Redis connections, so four
queues per running server adds up fast on a free tier. Crashed `nodemon`
instances hold theirs until they time out — if Redis starts refusing
connections, look for stray node processes before blaming the plan.

### There is a test suite now (2026-09-18)

Everything until this point was verified by driving a real browser once and
then deleting the artefacts. That catches what a person would see and
nothing else — the next change to the ban rules, the stats aggregations or
the hire clock had nothing watching it.

`cd server && npm test` — **157 tests, about seven seconds.** No framework:
node's own runner, `node:assert/strict`, and one dev dependency
(`mongodb-memory-server`). Full detail in `docs/testing.md`; what matters
here:

**Tests never load `server/.env`.** `tests/helpers/env.js` builds its own
environment and explicitly deletes `MONGO_URI`, so the live connection
string is not in the process at all. Each test file boots its own throwaway
`mongod` on a random local port. This is the point of the whole design: a
verification script once deleted a real student's event because it matched a
row by position against the live database, and no typo, bad query or copied
file can reach that data from in here.

The weight is on **guards rather than happy paths**, because most of them
exist to close a hole found late — deal endpoints with no ownership check,
reviews taking their subject from the request body, `sendMessage` never
checking membership, handlers spreading `req.body` into a model. Every one
of those now fails a test if it comes back.

It runs the **real Express app over real HTTP with a real cookie jar**, not
supertest and nothing mocked: this product's auth is httpOnly cookies, and
the likely break is a cookie not set, not sent back, or not cleared.

Three changes were needed in `src/` to make it runnable, all gated on
`NODE_ENV === 'test'` and therefore inert in development and production: the
rate limiters skip, winston goes silent, and the Redis client connects
lazily (it is imported by `auth.controller`, so otherwise every test process
opened a socket to a broker that is not there and kept the runner alive
after the last assertion).

Two environment notes worth keeping, because both read as something else
when they bite:

- The mongod data files go to `server/.test-db/`, not the OS temp directory,
  because **this machine's C: drive is under 500MB free and mongod refuses
  to build indexes below that**. The failure surfaces as a test hook error,
  not as a disk error. `TEST_DB_PATH` moves it.
- **Mongoose strips `createdAt` out of every update**, so backdating a
  document for the day-bucketing tests has to go through the driver
  (`Model.collection.updateOne`).

Found while writing it, and left alone deliberately: two JWTs signed for the
same user within the same second are byte-identical, because the payload is
`{ userId, iat }` and `iat` is whole seconds. It is not a hole — both tokens
belong to the same person — but it means "a reissued token differs" is not
a safe assertion, and refresh-token rotation has a sub-second window where
an old token still matches. Noted rather than fixed.

### Both frontends are code-split (2026-09-18)

Each app shipped as one JavaScript file, so opening the admin login
downloaded the dashboard's charts, the live socket client and every table
before it could ask for a password. Both builds had been flagged for it
since they were finished.

Every **route** is now a lazy import — `routes/AppRoutes.jsx` and
`routes/AdminRoutes.jsx` — so each page is its own chunk, fetched the first
time somebody goes there. Measured in a real browser against `vite preview`
with a cold cache, so these are bytes actually downloaded rather than
chunk-table arithmetic:

| | before (every route) | after |
|---|---|---|
| client `/` | 773.7 kB / 238.1 gzip | **552.7 kB / 183.0 gzip** |
| client `/browse` | same | 559.5 kB / 186.2 gzip |
| client `/login` | same | 627.9 kB / 202.1 gzip |
| admin `/login` | 588.8 kB / 189.9 gzip | **415.5 kB / 134.3 gzip** |

The client's login page is **heavier than its home page**, and that is not a
mistake: the sign-in form pulls `react-hook-form` and `zod` (~90 kB), which
no other first-visit page needs. The admin login is light precisely because
it does not use them.

**Do not lazy-load shared components.** Panel, Button, the masthead,
`motion.js` — those are imported normally and the bundler hoists them into a
chunk loaded once. Putting one behind a lazy import trades a single download
for a round trip on every page that uses it.

**`react-vendor` is a deliberate second split**, in both `vite.config.js`
files. It saves nothing on a first visit — the same bytes arrive either way
— but React is about a third of the compressed payload and only changes when
we upgrade it, so shipping a bug fix no longer invalidates it in everybody's
cache. It is scoped to `react`/`react-dom`/`scheduler` only: a catch-all on
`node_modules` was tried and made things **worse**, sweeping up gsap, zod,
react-hook-form and the icon set — libraries only some pages need, which the
bundler was already placing correctly — and handing them to every page.

Splitting needs somewhere to look while a chunk arrives, and the two apps
want different things:

- The client has **one boundary** around the whole route tree, falling back
  to `layout/RouteFallback` — breathing halftone blocks shaped roughly like
  a page, no spinner and no crimson. On a warm cache it is on screen for a
  frame or two, and something that appears for 40ms reads as a glitch rather
  than as progress.
- The admin has **two**. The page one lives inside `AdminWrapper`, around
  the `<Outlet />`, so the sidebar stays put — it is navigation, and a rail
  that vanished every time you clicked it would be worse than the wait. The
  outer boundary only ever covers login and the 404, and falls back to
  nothing, because the paper ground and its halftone live on `<body>`.

**Both 404s were a bare `<div>Page not found</div>`** — the only screens in
the product with no theme on them, reached by every typo and every stale
link. Both are real pages now (`pages/NotFound.jsx` in each app). Each
spends its panel's single crimson hit on a word in the headline, so the
button is ink — the same call `Suspended` and the deal card's return button
already make.

Verified: the client's `check:ui` across seven routes, and a throwaway
moderator driving all ten admin pages in a real browser — every chunk
loading, the sidebar surviving each navigation, no console errors, the 404
themed. 24 checks, run three times to confirm they were stable, the account
deleted by the id the script created, and a sweep afterwards confirming
nothing was left behind.

**The next available win, not taken:** `socket.io-client` (~90 kB, ~30 kB
gzipped) sits in the client's entry chunk, so a signed-out visitor
downloads it just to browse. Deferring it is not a config change —
`useNotifications` and `ChatWindow` read a module-level `getSocket()` inside
effects keyed on `isAuthenticated`, and that ordering only works because
`connectSocket` is synchronous. Making it async needs a socket-ready signal
threaded through both, which is a refactor of live chat with no frontend
tests behind it. Worth doing deliberately, not as a side effect of this.

---

## Deployment (2026-09-19)
One Render web service runs everything: the API serves `client/dist` at `/`
and `admin/dist` at `/admin` when `NODE_ENV=production`. **The full guide is
`docs/deploy.md`**; read it before touching cookies, CORS, `app.js` static
serving, or the admin base path. In short:
- One origin because there is no custom domain. Two `*.onrender.com` (or
  `*.vercel.app`) hosts are different sites, and the `lax` login cookie is
  not sent across sites. `none` would break Safari and iPhones.
- `trust proxy` is on in production (`TRUST_PROXY`, default 1). Without it
  the rate limiter sees one address for every student.
- The admin build uses base `/admin/` and a router basename. Dev and e2e
  still run it at `/` on its own port.
- `cd client && npm run test:prod` builds both apps and runs
  `tests/prod/production.test.mjs` against the production-mode server. The
  proxy test fails with `TRUST_PROXY=0`, as it should.

## The community handshake and event RSVPs (2026-09-21)
Lost & found, wanted and carpool posts are settled **from inside their chat
thread**, and the post updates itself. Before this the board was write-only:
a ride's `seatsAvailable` never moved (the number was decoration) and a
found wallet stayed up until its owner remembered to close his own card.

How it works: one side asks (`POST /chat/conversations/:id/claim`), the
post's owner confirms or declines (`PATCH /chat/claims/:messageId`). The ask
is a `type: 'claim'` message, so it sits in the thread like an offer does.
Confirming applies the effect: lost & found -> `resolved`, wanted ->
`fulfilled`, carpool -> seats decrease and the ride `closed` at zero. All
three lists already filter `status: 'open'`, so closing hides the post.

Non-obvious bits:
- **The effects are conditional updates**, not read-modify-write
  (`utils/communityClaim.js`). Two riders confirming the same last seat must
  not take it twice; the loser gets a 409 and the seat count never goes
  negative. Covered by a racing test in `tests/api/communityClaim.test.js`.
- **Only the post's owner decides.** The asker confirming their own request
  would be handing themselves a seat.
- **One open ask per thread**, or the owner gets two cards for one seat.
- `GET /chat/conversations` now returns `subjectState` per community thread
  (owner, status, seats left). That is what the thread uses to decide which
  button to show; without it the client would have to fetch each post.
- Listings are deliberately NOT claimable: a sale has its own handshake
  (offer -> deal -> code at the gate -> review).
- **Events, closed the same day.** RSVP was `$inc: { rsvpCount: 1 }` on
  whatever id it was handed: nobody was recorded, two taps counted twice and
  nobody could pull out. Events now keep `attendees: [{ userId, at }]`, with
  `rsvpCount` maintained alongside it (the admin lists read it), an optional
  `capacity`, `PATCH /events/:id/rsvp` to join and `DELETE` the same path to
  pull out. Both are conditional updates, so the last spot goes to exactly
  one person. Joining twice is a no-op, not an error.
- **The attendee list never leaves the server.** `forViewer` strips it and
  returns `rsvpCount`, `spotsLeft` and `isGoing` instead — the board is
  public, and who is going to what is not everyone's business. `isGoing`
  needs to know who is asking on a public route, which is what
  `attachUserIfSignedIn` (middleware/auth.js) is for: it reads the session if
  there is one and lets visitors through either way.

## Signing up actually means something now (2026-09-21)

The whole premise of this product is that everybody on it holds a college
address that was **checked**. Nothing enforced that. `login` never looked at
`isEmailVerified`, and the verify screen carried a button straight to the
sign-in form — so the flow was: register, click "I have verified — sign in",
and you were in, with the flag still `false`. Verified since forever, for
nobody. The flag was written by the link and then read only by a decorative
"Verified student" badge in five places.

Worse, there was no way back in if the link never arrived: registering again
answers 409, and there was no resend. The account was stuck for good. The
only escape was the bypass above, which is probably why nobody complained.

What changed:
- **`login` refuses an unverified account** with 403 and
  `code: 'EMAIL_UNVERIFIED'`. Checked *after* the password comparison on
  purpose — before it, a wrong guess would still reveal whether an address
  is registered.
- **`POST /auth/resend-verification`** mints a fresh one-day link. It answers
  the same sentence whatever it finds (unknown address, already verified,
  genuinely unverified), for the same reason `forgot-password` does. Its own
  rate-limit bucket, 5/hour counting successes: sharing the reset bucket
  would mean asking for a reset could block the link you need to sign in.
- **`/verify-email` is the way out of every corner**, not a waiting room. It
  carries a resend form on both the waiting and the failed state, pre-filled
  from router state (Register and Login both hand the address over). The
  failed state used to say "Start over" and link to `/register`, which
  answers 409 for an address that is already taken — a dead end dressed as
  an exit.
- **Login routes `EMAIL_UNVERIFIED` to `/verify-email`** with the address,
  the way `ACCOUNT_BLOCKED` routes to `/suspended`. It is not a typo in the
  password and should not look like one.
- **Joi now trims the email fields.** Every one of these controllers already
  called `.trim().toLowerCase()`, but the schema rejected the padding first —
  so a pasted address with a trailing space was a 400 on login, register,
  forgot-password and resend alike.

Two things a cold reader would not guess:

- **The 7 pre-existing accounts were grandfathered** on 2026-09-21, admin
  included — that account had never verified either, so turning the check on
  without this would have locked the only admin out of the deployed product.
  `npm run grandfather-verified -- --before <date> [--commit]`. It requires
  an explicit cutoff and reports before it writes, so it cannot quietly
  re-verify somebody who signs up tomorrow and ignores their link.
- **A broken mailer is now a deploy blocker**, and `npm run preflight` calls
  `transporter.verify()` to prove it. It used to be survivable: a failed send
  is caught and logged, and people could sign in regardless. Now it means no
  new student can ever get in, and the only symptom is somebody staring at
  "check your inbox". `CLIENT_URL` matters for the same reason — the link in
  the email is built from it.

Covered by `server/tests/api/emailVerification.test.js` (17) and
`client/tests/e2e/signup.test.mjs`, which walks the real screens: register ->
refused at sign-in -> ask for a fresh link -> open it -> in.

## The wanted board answers itself (2026-09-22)

`LookingFor` was write-only. A student posted "need a calculator", it sat
there, and nothing ever read it again — the model even carries an index
commented "for matching listings" that nothing used. The only way to find out
was to keep scrolling /browse, which is the job the wanted board exists to
save you.

An hourly job (`wantedMatch`, cron `30 * * * *`, offset from savedSearch's
`0 * * * *`) now matches open wanted posts against active listings and
notifies the student, linking straight to the best match.

**The important part is `src/matchers/`, which is a seam.** Everything that
asks "which listings answer this post?" goes through `matchers/index.js` and
nothing outside that folder knows how the answer is reached. The contract is
`findMatches(wanted, { since, limit }) -> [{ listing, score, shared }]`, and
it is `async` even though today's matcher awaits nothing — so swapping in a
vector lookup later touches this folder and a config value, not the service,
the job, the notification or their tests. Set `WANTED_MATCHER=semantic` once
`semantic.matcher.js` exists; keep the keyword one as the fallback for when
the embedding provider is unreachable, and as the thing to measure against.

Why a hand-written synonym list rather than embeddings, today: a college
marketplace has a small, stable vocabulary (~40 kinds of thing), and for a
fixed vocabulary a list somebody wrote is more accurate than a general model,
costs nothing, needs no API key, adds no latency and cannot break because a
key expired. It stops paying off when the vocabulary outgrows the list —
`tests/unit/vocabulary.test.js` has a `what a word list cannot do` block
holding the ceiling ("something to study on" will never find a desk), which
is what should start passing the day a semantic matcher lands.

Decisions that are not obvious from the code:

- **Category boosts, it does not filter.** A real wanted post on this
  deployment asks for a "calculator" and is filed under `books`, while any
  calculator listing sits in `electronics` or `stationery`. Filtering on
  category throws that match away, and miscategorised posts are the norm.
  The score is 85% "how much of what you asked for is present" and 15% "is it
  filed where you would have looked". Blended, not added: a one-word request
  matched exactly already scores 1.0, so a boost on top was clipped by the
  cap and the category made no difference at all.
- **The first run looks at the whole board**, not just listings newer than
  the post (`lastNotifiedAt` unset means no date filter). Saved searches work
  the other way round on purpose — you ran the search, saw the results, then
  saved it, so only new listings are news. Nobody browses before writing a
  wanted post, so what they are asking for is usually already up.
- **`lastNotifiedAt` only moves on a hit.** A post that matched nothing keeps
  scanning the whole board, so it still finds a listing posted before the job
  last ran.
- **Ambiguous words are deliberately absent from the vocabulary.** "notebook"
  is stationery far more often than a laptop; "keyboard" is a computer
  peripheral far more often than a piano. A wrong synonym is worse than a
  missing one — it notifies the wrong person, and they stop trusting alerts.
- **Unknown words fall through as themselves**, so the matcher is never worse
  than plain word overlap: "Cengel thermodynamics" still finds
  "thermodynamics by Cengel". The list only ever adds matches.

Dry-run against the live board on 2026-09-22 (read-only): all five real
wanted posts are junk ("dbjs", "gopal ki bund") and matched nothing, while
"need a laptop" found the HP Laptop at 0.85 and the sold Physics textbook was
correctly ignored.

### The semantic matcher (2026-09-22)

`WANTED_MATCHER=semantic` switches the seam to embeddings
(`matchers/semantic.matcher.js`). It is **not** the default: the vocabulary
matcher still is, because switching should follow `npm run match:compare`,
which runs both over the same board and prints what each found, rather than
a belief that vectors are better.

The one rule the whole file is arranged around: **a wanted post is never
worse off for having asked the semantic matcher.** No provider configured,
provider down, provider throwing mid-run — every path hands the question to
the keyword matcher instead of returning nothing. `OPENAI_API_KEY` in
`server/.env` is currently a 19-character placeholder, so today the semantic
matcher *is* the keyword matcher, and `match:compare` says so in as many
words rather than printing two identical columns and letting you conclude
they agree.

- **There is no vector database, on purpose.** Cosine in Node over a few
  hundred listings is microseconds and needs no Atlas index, no tier check
  and no second code path for the in-memory mongod the tests use. Atlas
  `$vectorSearch` earns its keep in the tens of thousands of documents; when
  the board gets there the change is inside `semantic.matcher.js`.
- **Vectors are cached on the documents** (`embedding.vector`, `.model`,
  `.sourceHash`), filled in by the hourly job and never on a request path.
  `sourceHash` catches an edited listing; `model` means changing the
  embedding model invalidates every vector rather than silently comparing
  two incompatible spaces. Steady-state cost of a run is one call for
  whatever was posted in the last hour.
- **`select: false` on both models, and a test pins it.** 256 doubles is
  bigger than the listing itself; without it every browse response would
  carry one per card. Anything that needs the vector asks for `+embedding` —
  and the wanted service must, which a test caught the hard way: without it
  the service re-embedded every open post every hour, forever, visible
  nowhere except the bill.
- **256 dimensions, not 1536.** text-embedding-3-small is trained so a
  shortened vector still works, and 256 stores six times less.
- **`SEMANTIC_THRESHOLD` is 0.66, measured on 2026-09-22 — and it is per
  provider.** It shipped at 0.45 on the reasoning that unrelated text scores
  0.1-0.3. Flatly wrong for `gemini-embedding-001` with retrieval task
  types, which puts everything in a narrow band: the first real run had the
  control post ("dbjs", meaningless) matching five listings at 0.57-0.59.
  Against the seeded board — right answers 0.67-0.74, wrong answers
  0.53-0.69, junk 0.59 at best — 0.66 keeps all six right answers and drops
  the junk. 0.70 would lose the room heater at 0.67, a worse trade: a missed
  match is invisible, a wrong one teaches people to ignore alerts. Re-run
  `match:compare` after any change of provider or model.
- **Two providers, in `matchers/embedders/`.** `gemini.js` (free tier, no
  card, `text-embedding-004`, 768 dims) and `openai.js` (paid,
  `text-embedding-3-small`, 256 dims). `embedder.js` picks by which key is
  actually set, Gemini first, `EMBEDDER` to force one. Nothing else to
  configure: drop `GEMINI_API_KEY` in `.env` and the semantic matcher works.
- **A cached vector records which provider made it** (`gemini:` / `openai:`
  prefix on `embedding.model`). Without that, switching provider would
  compare vectors from two different spaces and every score would look
  plausible while meaning nothing.
- **Gemini embeds a question and a listing differently** (`RETRIEVAL_QUERY`
  vs `RETRIEVAL_DOCUMENT`), which is what those task types are trained for —
  a short request lands nearer the longer listings that answer it rather
  than nearer other short requests. OpenAI has no such distinction and
  ignores the argument.
- **The Gemini key goes in the `x-goog-api-key` header, never `?key=`.** A
  failed fetch puts the URL in the error message and that message goes to
  the log file, which is exactly how the Redis password ended up in a log on
  this project. A test pins it.
- **Eligibility lives in `matchers/candidates.js`**, shared by both. Whether
  a listing is sold, or the asker's own, or over budget is correctness, not
  relevance — a matcher does not get a vote. Duplicated, it is how the
  semantic one would quietly start recommending people their own bike.

What the tests do and do not prove: `tests/api/semanticMatcher.test.js`
injects a stub embedder, so it covers caching, batching, staleness,
eligibility and both fallbacks, and reaches no network. It proves nothing
about whether real embeddings match well — nothing offline can. That is what
`match:compare` is for.

### Demo listings for testing the matchers (2026-09-22)

`npm run seed:demo -- --for <collegeEmail> [--remove] [--commit]` writes seven
listings and seven wanted posts to **the live database**. Run on 2026-09-22
for `anshbhardwaj.bt24cse@pec.edu.in`; remove with the same command plus
`--remove --commit`.

The fixtures are chosen, not invented. Two are worded so the vocabulary
already finds them, four share **no words at all** with the listing that
answers them ("somewhere to keep my food cold" -> "Mini fridge, 90 litres"),
and one is junk as a control. So the compare output reads as a scoreboard:
if the four `semantic` rows are still empty after switching to
`WANTED_MATCHER=semantic`, the switch bought nothing.

Baseline with no provider configured, 2026-09-22: keyword found 2 of 6, all
four no-overlap cases empty, control correctly empty.

Every listing belongs to one throwaway account (`demo.seed@pec.edu.in`, no
usable password) so removal is exact. The wanted posts belong to the real
student, because the notifications have to land somewhere visible.

**A real gap this surfaced.** A live wanted post reads `cycle`, `maxBudget:
100`, description "for one hour" — somebody wanting to RENT a cycle for an
hour. It matches nothing, correctly by the current rules (the ₹4,200 cycle is
over budget) and uselessly in fact: `LookingFor` has no `listingType`, so a
rental request is scored against sale prices. Neither matcher can fix that;
the model needs the field.

### Switching to Gemini, and two bugs it cost (2026-09-22)

Evidence for the switch, same board, `npm run match:compare`:

```
both agreed on   2
semantic only    5   <- what switching gains
keyword only     0   <- what switching loses
```

Top-1 was correct on all six seeded posts, including the four the word list
cannot reach ("somewhere to keep my food cold" -> "Mini fridge, 90 litres",
0.70). So `render.yaml` now sets `WANTED_MATCHER=semantic`, which is safe to
leave on regardless: with no key the matcher falls back by itself.

Two things went wrong on the way, both worth not repeating:

- **`text-embedding-004` does not exist for this API.** It 404s and says to
  call ListModels. The models actually served are `gemini-embedding-001` and
  the `gemini-embedding-2*` pair. Do not guess a model name — the one-liner
  that lists them is in the header of `embedders/gemini.js`.
  `gemini-embedding-001` returns 3072 dimensions by default (24KB a
  listing), so the request asks for `outputDimensionality: 768`.
- **A valid key read as "no key".** Google now issues 53-character keys
  starting `AQ.` alongside the older 39-character `AIza` form, and the
  shape check only knew the older one, so the matcher fell back silently
  with nothing to explain why. `embedders/keyShape.js` no longer guesses at
  prefixes for Gemini; it looks for placeholders instead, on word
  boundaries (a random key does contain "here" or "todo" about one time in
  five thousand). The fallback warning now says WHICH key was rejected and
  why, because a silent fallback right after pasting a key is the confusing
  case. Both shapes are pinned by tests.

## "Goes with this" — the cross-sell, and the RAG (2026-09-23)

Viewing a listing shows what else on the board goes with it: a phone offers
the cover, the screen guard and the power bank that are genuinely for sale.
`GET /listings/:id/goes-with`, strip on the detail page.

**This is the one genuinely RAG-shaped thing in the codebase.** Retrieve the
listings actually on the board -> put them in the prompt -> ask which go with
this one and why. It is RAG rather than a chatbot because of
`crossSell.service.js#pick`: the model is shown a NUMBERED list and only
numbers it was shown are accepted back, so it cannot recommend a phone case
nobody is selling. Whatever it returns, what reaches a student is real
listings from the list it was given.

Measured on the live board, 2026-09-23: 18 listings, 7 generated, 4 from the
map, 7 with nothing to suggest. Redmi Note 12 -> its cover and screen guard;
the planted decoy (another phone) correctly not suggested; Cengel
Thermodynamics -> the Casio calculator, which nobody wrote down anywhere.

Decisions that are not obvious from the code:

- **Candidates are NOT the nearest listings.** Nearest-by-embedding finds
  SUBSTITUTES — other phones — and a cross-sell wants COMPLEMENTS. Reaching
  for the semantic matcher here is the obvious move and it is wrong. The
  model gets a broad slice of the board and does the picking.
- **Numbered, not by id.** An ObjectId is 24 characters the model has to
  copy back perfectly; one wrong character is a dead suggestion. A small
  integer is hard to get wrong and trivial to validate.
- **Nothing runs on a request path.** The hourly job (`:15`, offset from the
  other two) writes `goesWith` onto the listing; the page reads it. A model
  that is slow or down costs a little quality, never a page — and a demo
  cannot fail live, because the demo reads MongoDB.
- **Three layers: cached -> generator -> hand-written map.**
  `matchers/companions.js` is the map, and it is also why this works at all
  on a small board. Collaborative filtering ("people who bought X also
  bought Y") needs thousands of transactions; there are about three deals.
- **The empty state is the feature.** Most listings have no companion for
  sale. `missingFor` names what is absent and the page offers to post a
  wanted request, which the matcher then answers — browse -> cross-sell ->
  wanted post -> semantic match -> notification.

**The cue (2026-09-25).** The strip sits below the photo, the description
and the seller panel, so on a phone the one thing that might sell a second
item was the one thing nobody saw. `GoesWithCue.jsx` is a bar that rises
from the bottom edge naming what is down there and scrolls to it when
tapped. Deliberately not a modal: a dialog over a listing somebody just
chose to open interrupts the thing they came for, and the first instinct of
anyone who meets one is to find the X. It removes itself the moment an
IntersectionObserver says the section is on screen — which is also the
moment it has done its job, so there is nothing to dismiss. It never appears
at all on a window tall enough to show the section already. Motion is
`cueIn` / `cueOut` in `lib/motion.js`, not gsap in the component.

Two bugs found writing the test for it, both of the silent kind:

- **The controller dropped `missing`.** `goesWithFor` returns it, the page
  reads `goesWith.missing`, and the response never carried it — so the whole
  "nobody is selling one, shall we ask?" half of the feature did nothing at
  all, with no error anywhere.
- **The e2e assertion was a race.** Suggestions are a SECOND round trip (the
  query only starts once the listing has loaded), so they can land after
  `page.go()` has gone quiet. Asserting straight after it passes on this
  machine and fails on a slower one; the test waits for the text now.

Two things the free tier taught us on the day:

- **`MODELS` is a list, not a model.** `gemini-2.5-flash` and
  `-2.5-flash-lite` answer 404 "no longer available to new users";
  `gemini-3.5-flash-lite`, `3.1-flash-lite`, `3.8-flash` and `flash-latest`
  answered 503 "high demand". `gemini-flash-lite-latest` worked in 36s. So
  the generator tries several and remembers which answered.
- **The timeout is 90 seconds**, which is absurd for a web request and right
  here. At the 20s originally used, every single call timed out and every
  listing silently fell back to the map — the feature looked like it worked.

Scripts: `npm run crosssell:run` (or `-- --all` to ignore the cache) does
what the job does, without Redis. `npm run seed:demo` now seeds companion
pairs and a decoy of the same kind as each anchor, because the mistake this
feature makes is suggesting a substitute and nothing catches that if there is
no substitute to be tempted by.

Still open, and worth knowing before the AI work starts:
- `services/ai.service.js` (`suggestPrice`, `getScamScore`, `gpt-4o-mini`)
  is **dead code** — nothing has ever imported it.
- `utils/scamScore.js` **cannot reach its own threshold**. It is called as
  `calculateScamScore(req.body)`, but `categoryAvgPrice` is never in the
  body, so the 40-point price branch never runs. Maximum reachable score is
  55; `listing.controller.js` quarantines at `>= 70`. No listing has ever
  been flagged, and the admin pending queue is unreachable by that path.
- `savedSearch.service.js` matched with `$text` (whole words only), the very
  thing `listing.controller.js:58` has a comment explaining it avoided for
  the browse search. **Fixed 2026-11-20** — see "Search knows what things
  are" below.

## Search knows what things are (2026-11-20)

Typing a description of a thing into Browse found nothing — "something to
keep food cold" returned no fridge — and somebody who saved "cycle" was never
told about a Hercules. Both were word matching (a regex on browse, `$text` on
saved searches), and the campus vocabulary is the one thing word matching
cannot do. Both now go through retrieval, the same embeddings the wanted
board runs on. This closes the two roadmap items that said so.

**One claim in here was wrong and is corrected below:** this does not make a
one-word synonym work. Measured on the demo board, "bike" scores 0.652
against a cycle and the bar is 0.66. See "What it does and does not reach".

**`matchers/retrieve.js` is new, and it is deliberately not
`semantic.matcher.js`.** That file answers one question — "which listings
answer this wanted post?" — and its candidate rules are built around it: the
asker's own listings are excluded, a stated budget filters. Browse and saved
searches ask the same *kind* of question over a different set. So the shared
half moved out: text in, vectors compared, listings above a threshold, best
first. **Who is eligible is the caller's business**, passed in as a plain
Mongo filter. One threshold (`SEMANTIC_THRESHOLD`, 0.66), one embed budget,
one place to tune.

This is retrieval, **not** RAG. Nothing here generates anything. The one
piece of real RAG in the product is still `crossSell.service.js`.

### Browse search is two tiers, and the second one has a gate

The regex still runs first and still answers most searches. Retrieval runs
only when **both** are true:

- `deep=1` — the student actually submitted, rather than typed a letter
- the keyword pass came up short (under `DEEP_SEARCH_FLOOR`, 5 — less than
  one row of cards, which is where the page starts reading as "nothing here")

That is the natural-language case and almost nothing else. **The gate is the
whole design.** This box searches as you type; embedding a query is a network
round trip, so doing it per keystroke would be slow, expensive and
rate-limited — and it would buy nothing, because a half-typed word has no
meaning to retrieve. A page the regex answered well never reaches a model,
and neither does typing.

### What it does and does not reach (measured 2026-11-21)

On the seeded demo board, with `gemini-embedding-001` and the 0.66 bar,
queries embedded as `query` against listing documents:

| query | best match | score |
|---|---|---|
| "a bike to ride around campus" | Firefox cycle | 0.706 |
| "something to keep food cold" | Mini fridge | 0.675 |
| "somewhere to study in my room" | Study table | 0.70 |
| "something to stay warm this winter" | Bajaj room heater | 0.661 |
| "phone charger for long days out" | 20000mAh power bank | ~0.69 |
| **"bike"** | **Firefox cycle** | **0.652 — misses** |
| "warm" | Bajaj room heater | 0.634 — misses |
| "cycle" | Cycle lock | 0.687 — hits, but the lock outranks the cycles |

So **phrases work and single words sit right on the line.** A word carries
less to match on than a sentence, and the threshold is shared with the
wanted board, whose posts are all sentences — which is why 0.66 suits them
and strands "bike" by eight thousandths.

Deliberately not fixed by lowering it. At a bar low enough to admit "bike"
(0.65), the top hit for it is the **cycling helmet** at 0.655, not a cycle:
the accessory/alternative confusion that the substitutes row has to subtract
its way out of shows up here too, and there is no anchor to subtract
against in a search box. A better-ranked miss beats a badly-ranked hit. If
it is ever worth having, it wants its own threshold and its own
measurement, not a nudge to the shared one.

`deep` rides in the **URL**, like every other filter on this page, so a
result stays shareable and survives a reload. It is dropped the moment the
student changes anything else: a filter tweak is not a fresh decision to
search.

Three things that are easy to get wrong here, all of them now pinned by a
test:

- **The stated filters still apply.** The `$or` text clause is stripped out
  and the rest of the filter — category, price ceiling, condition — is passed
  to retrieval as the candidate set. A price ceiling is a constraint, not a
  hint; applying it after ranking would return listings the student said
  they could not afford.
- **Retrieval's ordering is kept.** The second tier re-queries to populate
  the seller (retrieval works on lean documents), and a `$in` query comes
  back in `_id` order, which means nothing to a reader. The hits are
  re-sorted back into the order retrieval ranked them.
- **Duplicates are dropped.** Retrieval legitimately finds listings the
  regex already found — one hit is under the floor, so the second tier still
  runs and would otherwise show it twice.

**The masthead forwards `deep`, which is not a detail.** `SearchBar` is
rendered `lg:hidden` on Browse, so at desktop width the Navbar's box is the
*only* search box. Its `goSearch` dropped the second argument, so Enter and
GO on desktop could never have reached the second tier — the feature would
have worked on a phone and silently not on a laptop.

### Saved-search alerts

Same retrieval, and here it is the only text path — there is no keyword
fallback, which is a real change and worth stating plainly. If no embedding
provider is configured, a saved search **with text** now says nothing where
`$text` used to say something occasionally and wrongly. That is the right
outcome for an alert: an unprompted notification has a higher bar than a
page the student is already looking at, and "we found nothing" is a better
failure than "we found the wrong thing at 7am". `GEMINI_API_KEY` is set
locally and must be set on Render for alerts to fire at all.

Structured filters still run in the database. Only the free text is
semantic. A saved search with filters and no text skips retrieval entirely —
there is nothing to retrieve, and every new listing passing the filters is a
match.

### The cross-sell saw 40 listings and now sees 120

Unrelated to the above, found while reading it. `crossSell.service.js` showed
the model the **40 newest** listings and asked it to find a companion. On a
board where the matching case is three months old, that quietly guarantees
it cannot — and the failure looks like "the AI found nothing" rather than
"the AI was never shown it". Each candidate costs about ten tokens of
prompt (an id, a title, a price), so 120 is still a small ask of flash-lite
and covers the whole board at campus scale.

### Tests

`tests/api/retrieval.test.js`, 8 tests. **Retrieval is stubbed, not run** —
a real embedding call needs a provider, a network and a bill, and none of
that is what these assert. What they pin is whether the callers ask for it
at the right moments and do the right thing with the answer: that a keyword
hit skips it, that a keystroke never reaches it, that a provider outage
degrades to the keyword results rather than an error page, that the filters
reach it, and that a saved "cycle" produces one notification about a bike.
The stub replaces `retrieve.semanticSearch` on the module, which works
because both callers resolve it late.

Full suite: 327 passing. `docs/testing.md` had a coverage table claiming
157 and missing seven files; it is current now.

## "More like this, under ₹X" — the substitutes row (2026-11-20)

The second row under the cross-sell strip, and the other half of the pair:
goes-with answers *what else do I need*, this answers *what else could I buy
instead*. `GET /listings/:id/similar`.

**The endpoint already existed and answered neither question.** It was
`category + newest, limit 8` — which put a ₹40,000 laptop under a ₹900
calculator because both are electronics, and ordered by a date no shopper
cares about. It now ranks by meaning and filters by price.

`matchers/retrieve.js` gained `similarTo`, next to `semanticSearch`.

### It never touches the network, and that is the design

`similarTo` compares **cached vectors only**. No embedding call, no cache
write, not even a provider check — if the anchor's vector is missing or
stale, it returns nothing and the caller falls back. A candidate with a
stale vector is skipped rather than refreshed, because refreshing is the
hourly job's business.

This is the same rule browse search obeys with its `deep` gate, for the same
reason, and it is stricter here: a listing page is an ordinary page load, not
something the student asked for. Browse search may spend a round trip
because somebody pressed GO. Nothing may spend one because somebody opened a
listing.

A consequence worth knowing: **a listing has no meaning-ranked row in its
first hour**, until the job writes its vector. That is what the fallback is
for.

### The threshold is 0.80, and it was measured

`npm run similar:run` prints the pairwise score distribution on a real
board, read-only, calling nothing. The board was empty when this was built
(see roadmap item 1), so the number came from an 18-listing hand-built board
embedded with the real provider — `gemini-embedding-001`, 768 dims:

| pair | score |
|---|---|
| same kind (two bicycles, two calculators, two thermo textbooks) | 0.822 – 0.923 |
| same category, different thing | up to 0.858 |
| different category | up to 0.823 |

**The bands overlap, and no threshold separates them.** That is the finding,
and it is more useful than the number: every pair that breaks the ordering
is a **complement**. A phone and its own back cover score **0.858**; two
different phones score **0.832**. A calculator and a maths textbook score
0.823. A thing and its companion get described in the same words, so meaning
cannot tell *instead of this* from *along with this* — which is also why the
cross-sell was right never to use nearest-by-embedding for its candidates.

So the row subtracts rather than tunes: **whatever `goesWith` already holds
is removed from the result.** That kills the worst leak by construction, and
0.80 can then sit low enough to clear every same-kind pair with room to
spare (the worst was 0.822, and the bicycles — different brands, different
wording — are the hard case this feature exists for). Raising it to 0.84 to
shut the complements out took the bicycles with it.

Pinning the same item in both rows would have been the visible bug: a cover
in "goes with this" *and* in "more like this" reads as broken, whichever one
is right.

### What the heading promises, the query enforces

The row says "under ₹X", so price **filters**, it does not rank — and the
fallback applies it too, because the heading is the same either way. A free
listing keeps the plain "More like this": "under Free" is nonsense.

`listingType` filters for the same reason the wanted board grew the field
(see "The wanted board asks two questions now", below): ₹120/day is not
"cheaper than" a ₹2,100 bike, it is a different kind of number. A hire is
never offered as a substitute for a sale, or the reverse.

Four items, like the strip above it — a row, not a wall. It also means the
marginal matches at the bottom of the ranking mostly never get a slot: they
only surface when there are fewer than four good ones. The server decides
how many, so the page no longer slices the result and cannot disagree with
it.

The response carries `source`: `semantic` when retrieval filled the row,
`category` when the fallback did. Same shape as goes-with, and it is how the
tests tell the two paths apart.

### Tests

`tests/api/similar.test.js`, 12 tests, and **nothing is stubbed** — unusually
for this suite. Since `similarTo` only ever reads cached vectors, the tests
write their own: hand-made unit vectors of the form `[cos t, sin t, 0]`
against `[1, 0, 0]`, so the cosine *is* the number in the constant's name.
The real retrieval code runs, arithmetic included.

They cover the ranking (the closest match first, not the newest), the three
rules (nothing dearer, nothing of the other type, nothing the strip already
shows), both fallback paths, and that an edited listing is not matched on its
old vector. Verified by breaking it: dropping the price filter and the
companion filter fails exactly three of them and no others.

Full suite: 339 passing.

## Photos open, and sellers can frame them (2026-11-22)

Two things, both about the same complaint: a photograph on this board was
only ever visible at the size the grid gave it.

**A photo opens full size** from a card in Browse, Events and Lost & Found,
and from a listing page. `ui/Lightbox` + `ui/PhotoExpand`, both specced in
`docs/design-system.md`. On a listing page the thumbnail strip gained a
second meaning: the first press on a thumbnail is "show me this one", a
press on the one you are already on is "closer".

**A seller can crop before uploading.** `listing/CropModal`, wired into
`ImagePicker`, which is the single upload surface for listings, events AND
lost & found — so one change covered all three forms.

**Cards zoom under the cursor.** `ListingCard` already carried a `group`
class with no `group-hover:` rule anywhere, so the hover zoom had been
intended and never built. It is `.art--zoom` now.

### The listing card is no longer one big link

This is the part to know before touching `ListingCard`. It was
`Panel as={Link}` — the whole card one `<a>` — and **an expand button cannot
live inside that**: a `<button>` inside an `<a>` is invalid HTML and
browsers and screen readers disagree about which one a click belongs to.

So the card uses a **stretched link**: the title carries the one real `<a>`
with `after:absolute after:inset-0`, which keeps every part of the card
clickable, and `PhotoExpand` sits above it on `z-10`. One link, one button,
no nesting, and only a normal titled link in the accessibility tree.

Remove that `z-10` and the stretched link covers the button, which looks
like nothing at all going wrong. `tests/e2e/photo-lightbox.test.mjs` fails
when it is removed — and fails *only* on the Browse card, while the
lost-and-found one (no stretched link) still passes, which is the right
discrimination.

### Decisions that are not obvious from the code

- **The expand control is always visible, not revealed on hover.** `:hover`
  sticks after a tap on a touch screen, so a reveal would either never
  happen or never undo. It is also more discoverable, and an inked square
  with a glyph belongs on this page anyway.
- **Bottom-left, everywhere.** It is the one corner free on all three card
  types; the other three are taken by badges and the price slab. One place
  means a student learns it once.
- **4:3 crop, not free-form.** That is the shape of the wells it crops for.
  A free-form crop lets somebody produce a 3:1 letterbox that the card then
  crops *again*, which is worse than not offering it.
- **Pan and zoom, not drag-handles.** The frame stays put and the photo
  moves under it — the gesture from every phone gallery, and it cannot
  produce an invalid selection.
- **The crop is optional and non-destructive.** Nothing runs unless asked,
  and the original file is kept until "Use this crop" is pressed. "Keep the
  original" is the other button, and it says what it does.
- **`photoSwap` is a wipe, not a cross-fade.** A fade between two
  photographs reads as a slideshow, and nothing else in this system fades
  between two states.
- **Crop geometry is derived, never stored twice.** `userOffset` is null
  until somebody drags, and the offset in use is computed and clamped on
  every render. The first version stored the offset and used an effect to
  tidy up after a zoom, with `offset === {0,0}` as its "still centred"
  sentinel — which is a legitimate clamped value, so dragging to the left
  edge and then zooming threw the framing away.

### Known limits

- **EXIF orientation is not corrected.** A photo straight off a phone that
  relies on an orientation flag can crop rotated, because `drawImage` reads
  raw pixels while `<img>` honours the flag. Not hit in testing on desktop
  screenshots; worth a look if a real phone upload comes out sideways.
- Covered by `tests/e2e/photo-lightbox.test.mjs` (4 tests). The existing
  `navigation`, `smoke`, `goes-with` and `community` e2e tests all still
  pass, which is what clears the card refactor.

---

## The wanted board asks two questions now (2026-11-22)

Two things that turned out to be one change, because both are the same four
files.

### A want says whether it wants to buy or to borrow

`LookingFor` had no `listingType`, so the board could only ever ask one of
the two questions — and the one it asked was the wrong one for some of the
posts on it. A live post read **"cycle", ₹100, "for one hour"**: somebody
wanting to rent. It was scored against ₹4,200 sale prices, matched nothing,
and nothing in a log said why. Correct by the rules in force, and useless in
fact.

No matcher could fix that, which is the part worth keeping hold of: buying
and renting are not degrees of the same question, they are different
questions about different listings. So it is a **filter** in
`matchers/candidates.js` — the one place both matchers share — and not a
ranking signal.

**The budget was the second half of the same bug.** A rent listing's `price`
is a *rate* per `rentPeriod`, so `price <= maxBudget` was comparing two
different units: ₹150 a day against ₹900 a week said "too expensive" about
something that works out cheaper. The want now carries a `rentPeriod` too,
the budget is converted to a daily rate, and every period is compared in
those terms.

A rental want that never said *per what* keeps the type filter and **drops**
the budget one. A guessed unit is wrong by a factor of thirty, and
over-showing beats silently hiding everything affordable.

`listingType` is defaulted to `'sale'` rather than required — almost every
want is a purchase, and the posts written before the field existed have to
mean something. Two consequences to know:

- `candidateQuery` reads `wanted.listingType || 'sale'`, because a document
  fetched with `.lean()` skips Mongoose defaults.
- The default is applied in the **validator** as well as on the model, so a
  post that came through the API always carries the field explicitly.
- `scripts/backfill-wanted-type.js` (`npm run wanted:retype`) re-reads the
  old posts for rental wording — rent, borrow, hire, "for one hour", "per
  day". Dry run by default; it only ever moves a post *to* `rent`, never
  back. On the live board it reads 13 posts and finds exactly the one from
  the paragraph above.

### A want can carry a reference photo

Not a record of an object somebody owns — a photo of **the kind of thing**:
"a cycle like this one", "this edition of the textbook". Three photos, not
six, and the same `ImagePicker` (so the same cropper) the listing form uses.
`images` is deliberately **absent from the validator**: the only way a photo
reaches a want is multer having actually uploaded one, so a client cannot
name a URL and put any image on the board under its own name.

`upload.array()` passes a non-multipart request straight through, which is
what keeps the JSON caller working — the "nobody is selling the thing that
goes with this" button on a listing page posts here with no files at all.
That is covered by a test, because it is the kind of caller nobody thinks
about when adding an upload handler.

### The card had to be rewritten, and the stamp is not decoration

`components/community/WantedCard.jsx`, lifted out of the page the way
`EventCard` and `LostFoundCard` were.

**A want showing a photo of the thing somebody wants looks exactly like a
listing of the thing they have**, and the two invite opposite actions. Three
things stop that misread:

- **WANTED**, stamped top-left on every card, the way Lost & Found says LOST
  or FOUND. Ink, not crimson: a standing request is not urgent.
- **To rent** top-right when it is a hire — the same corner a listing puts
  "For rent" in, so the two boards read the same way round.
- **"up to"** in front of the budget. A number stamped into that corner is
  an asking price everywhere else in the product. `PriceSlab` grew a
  `prefix` prop and `.slab__prefix` for it, rather than the page hand-rolling
  a slab.

No budget stated means **no slab at all** — `PriceSlab` stamps "FREE" on an
empty price, which on a want would read as an offer.

`tests/e2e/wanted-board.test.mjs` asserts those three bits of text are on
screen, because the risk here is a misread rather than arithmetic, and no
unit test can tell you a stamp rendered. Renaming the stamp or dropping the
prefix fails it; checked by doing both.

---

## The board can be narrowed, and the photo is read (2026-11-23)

The two things the previous section left open.

### Buy or rent, on the board

`?listingType=sale|rent` on `GET /lookingfor`, and two chips. An allow-list,
not a pass-through, because the value goes straight into a Mongo filter.

**`sale` is asked as `$ne: 'rent'`, not as equality.** The posts written
before the field existed have no `listingType` to match, and they are
purchases — a plain `{ listingType: 'sale' }` would hide every one of them
from the tab they belong to. Same reading as `candidateQuery`'s
`wanted.listingType || 'sale'`, for the same reason.

What gave, on crowding: **two category chips.** The row holds "Everything",
"To buy", "To rent" and four categories instead of six. The type split is
the one that changes what the board is *for*; a category filter on a board
of thirteen posts mostly returns nothing. "Everything" clears **both**
filters — it is the show-me-the-whole-board reset, which is what it already
meant, and a second "all" chip for the second axis would have been the
ambiguous version of this.

### The matcher reads the photograph

A caption, not a second vector. **This is a deliberate departure from what
the roadmap item said** ("needs an image embedding"), and the reason is the
threshold: 0.66 in `semantic.matcher.js` was calibrated by measuring a real
board, a multimodal space would need its own number measured the same way,
and there is nothing to measure it on yet. Two uncalibrated thresholds is
worse matching, not better. Google's multimodal embedding also lives on
Vertex AI, which wants a GCP project rather than the plain API key
everything else here uses, and the listings would have to be re-embedded
into that space too — so the cost is the whole board, not the few posts with
a photo.

Captioning puts the picture into the space that already exists:

1. The hourly job asks the generator what is in the lead photo
   (`services/photoCaption.service.js`).
2. The caption is stored on the post (`photoCaption`, `select: false`).
3. `textOf` in the semantic matcher appends it, so it is part of the text the
   post is embedded from.

Step 3 is the whole trick: **the matcher knows nothing about photographs.**
Adding a caption changes the hashed source text, so the existing staleness
check marks the cached vector stale and the existing embedder re-embeds it.
No new vector, no new space, no new threshold.

**Measured on the real board, 2026-11-23.** A deliberately vague want —
"need one of these / as in the photo" — with a photo of a bicycle, scored
against the 16 live listings:

| | words only | with the caption |
|---|---|---|
| Firefox single-speed cycle | 0.634 | **0.671** |
| Hercules Roadeo 26in gear cycle | 0.634 | **0.666** |
| Cycle lock with keys | 0.647 | 0.657 |
| Cycling helmet, medium | 0.630 | 0.645 |
| Mini fridge, 90 litres | 0.640 | 0.566 |
| Casio fx-82MS calculator | 0.630 | 0.560 |
| Cengel Thermodynamics | 0.601 | 0.534 |
| **over the 0.66 bar** | **0** | **2** |

Words alone put everything in a flat 0.59–0.65 band — "need one of these" is
near-equidistant from the entire board, which is exactly the uselessness the
feature exists for. The caption does not just lift the right answers over
the bar; it **pushes the wrong ones down 7–8 points**. The band separates,
which is why the existing threshold still holds.

Gemini's actual caption for that photo: *"Bicycle with a front metal basket
· bicycle · bike · basket · cycle · transport · ride"*. 7.3 seconds. Handed the
Cloudinary stock photo of two people instead, it returned an **empty**
caption — the "if it is not a thing that could be bought or borrowed, say
nothing" rule, working on real input.

### Three decisions worth keeping hold of

- **The capability is asked about, never assumed.** `describeImage` is an
  *optional* method on the generator seam and `canSeeImages()` reports
  whether the active provider has it. A text-only provider handed an image
  it could not read would answer from the prompt alone and return a
  confident description of a photograph it never saw — and an embedded guess
  is indistinguishable from an embedded fact. No caption beats that.
- **The caption is never shown.** `select: false`. It is machine-written, it
  is sometimes wrong, and a student would read it as the product putting
  words in their mouth. It exists to be embedded.
- **A photo with nothing in it is still recorded as read.** `isFresh` is
  keyed on the image URL and the model, deliberately *not* "and it has text
  in it" — otherwise one blurry photo costs a model call every hour until
  the post expires.

And the SSRF note: `photoCaption` fetches a URL out of the database, which
is a request the server makes on somebody else's say-so, from inside
wherever it is deployed. The host is an **allow-list** (`*.cloudinary.com`,
https only), not a sanity check. `images` can only be written by multer
today, so in practice the URLs are always ours; the allow-list is for the
day that stops being true.

### Still open here

- **Listings are not captioned, only wants.** The want is the
  under-specified side — a seller writes a title and a description because
  they know what they have. Captioning the board as well would help and
  costs one model call per listing; worth it once there are photographed
  wants to measure against.

## The suites, once the disk allowed them (2026-11-23)

Both suites ran. **375/375 server, 94/96 e2e**, and everything still failing
is the full `C:` drive rather than the code — see ROADMAP item 2 for the two
signatures (`mongod` `fassert()` under parallel runs; the admin vite server
losing a memory commit) and the fix, which is free space.

The wanted-board filter test passed only after a fix to the **test**, and the
failure is worth remembering because it reads as a product bug. It waited for
a card to *disappear* after pressing a filter chip:

```js
await press(tab, 'To buy');
await tab.waitForFunction(() => !document.body.textContent.includes(other));
assert.match(await boardText(), /the one that should be left/);   // empty
```

That wait is satisfied the instant react-query starts the next fetch and
empties the list, so the assertion then reads a board that is merely still
loading — indistinguishable from the filter having dropped everything. The
board was fine; the proof was mistimed.

Waiting for the card to *appear* instead does not work either, because both
cards are already on the unfiltered board, so the wait passes immediately.
The condition has to be the settled board — the right card present and the
wrong one absent, in one predicate:

```js
const settled = (shown, hidden) =>
  tab.waitForFunction(
    (a, b) => {
      const text = document.body.textContent;
      return text.includes(a) && !text.includes(b);
    },
    { timeout: 20000 }, shown, hidden
  );
```

Any e2e assertion about a react-query list after a filter change needs that
shape. Runtime of the file halved as a side effect, because the waits now
resolve instead of burning their timeout.

The board's server-side filter turned out to be covered already, in
`tests/api/wantedMatch.test.js` — both tabs, the pre-field post and the
unknown value. Two cases were genuinely missing and are now there:
`?listingType[$ne]=zzz`, which arrives at express as an **object** and would
be a working query operator if it were spread into the filter, and the type
and category narrowing together. 375 tests.

## Signing up no longer waits for mail (2026-12-03)

Registration created the account, started a verification email it never
awaited, and answered "check your inbox". Login then refused the account
until the flag flipped. On the deployed host outbound SMTP is blocked, so
the mail never arrived, and `sendVerifyEmail(...).catch(log)` meant the
failure showed up nowhere a student or we would see it. Registering again
was a 409 because the address was taken. The result was an account that
could not be used, could not be remade, and gave no reason.

**Registering now creates the account and signs the student in.** The user
is written with `isEmailVerified: true`, no mail is sent, and `register`
issues cookies through the same `issueSession` helper `login` uses — one
helper rather than two copies, because the bug waiting in two copies is one
of them setting a different cookie maxAge.

The `!user.isEmailVerified` gate is gone from `login`, which also rescues
the accounts already stranded in the live database. Nothing migrates them;
login simply stopped asking.

**What it costs, stated plainly:** the college-email rule is now a check on
the DOMAIN, not on who owns the address. Anyone who knows the format can
register as any `pec.edu.in` address. That was the product's one hard
promise, and it is now a soft one.

The verify-email endpoint, its token and `resend-verification` were all
kept, working and tested. Nothing sends a link today — `resend` is inert
because its `!isEmailVerified` guard is false for everyone — but the whole
mechanism is intact for the day a working mail transport makes the link
worth reinstating. Putting it back means restoring the gate in `login` and
the model default; it should not have to be rebuilt from memory.

`tests/api/emailVerification.test.js` was rewritten around the new flow (20
tests): registering returns a real session that works on a protected route,
the stranded accounts can sign in, the refusals that still matter (wrong
password, suspension) are untouched, and the link machinery is still proved
correct. `tests/e2e/signup.test.mjs` walks the new path.

## Next up

**The student-facing product loop is closed end to end, and every screen in
both apps is built.** No stubs remain in `/admin`. What is left:

1. **Chat sockets were wide open, fixed 2026-09-19.** `sockets/events.js`
   trusted the conversation id it was sent: any signed-in student could join
   a stranger's room and read it live, post or offer into it, or set its deal
   status. Every conversation event now goes through `findOwnConversation`;
   message and offer bodies go through `utils/chatMessage.js` (shared with
   the REST send path); `listing:priceUpdate`, an open broadcast nothing
   listened to, is gone. `conversation:join` takes an optional ack. Covered
   by `client/tests/e2e/chat-security.test.mjs` (fails with the check
   removed) and `server/tests/unit/chatMessage.test.js`. One message in the
   live data (prithvi, in an Ansh <-> Gopal thread) was posted this way
   before the fix; it was left in place.
2. **The client entry still carries `socket.io-client`** (~30 kB gzipped)
   for signed-out visitors. See the end of the code-splitting section above
   for why it was left and what deferring it costs.
3. **The admin app has only a layout test.** `client/tests/e2e`
   boots its own stack (in-memory mongod on a throwaway dbPath ->
   `server.js` on 5055 -> vite `--mode e2e` on 5199 -> headless Chrome) and
   never touches Atlas or the dev servers. Run it with
   `cd client && npm run test:e2e` (~2 min). Covered:
   - `smoke.test.mjs`: the front page renders clean, a seeded listing
     reaches /browse, sign-in through the real form lands a session.
   - `deal.test.mjs`: the whole sale loop with two people in two tabs:
     post through the form -> message -> live reply over the socket ->
     offer -> accept -> show code / enter code -> both confirm (listing goes
     `sold`) -> review. One test, one named step per stage.
   - `navigation.test.mjs`: every student page has a link a user can
     actually click, at desktop width and at phone width, from a page that
     is not Home. It never opens a destination by URL, so a link that exists
     at only one screen size fails.
   - `admin-layout.test.mjs`: the admin sidebar is a rail at desktop width
     and a drawer behind a menu button below `lg`. The drawer opens, and
     closes on a link, on Escape, on the scrim and on its close button,
     and the phone page does not scroll sideways. `startStack({ admin: true })`
     also boots the admin app on 5200 (`admin/.env.e2e`); the API's
     ADMIN_URL already points there, so CORS lets it in.
   Next: an admin flow (the moderation queue: student reports -> moderator
   acts), then the rent path through `RentalLengthModal`.
   Notes a cold reader would trip on:
   - `page.errors` drops Chrome's "Failed to load resource" lines; failed
     API calls land in `page.failures` instead, with the URL. The only 4xx
     allowed there is the signed-out session probe (401 on `/users/me` and
     `/auth/refresh-token`), which is how the app learns nobody is signed in.
   - `/users/me` fires twice on load in dev. That is StrictMode; the second
     call queues behind the single refresh as designed.
   - The first run downloads a ~345MB MongoDB archive (unpacked, 74MB in
     `~/.cache/mongodb-binaries`). On a cold cache that can blow the 180s
     `before` hook, so just run it again.
   - `server.js` skips the Bull job queues when `NODE_ENV=test`; the
     harness runs with no Redis.
   - Wait for chat text with `waitForMessage`, not `waitForText`. The
     conversation list shows each thread's latest message, so page-wide
     text matching passes even when the socket never delivered it. This
     was caught by breaking the socket listener on purpose: the page-wide
     version still passed.
   - `press` and the nav test only click once a tap would land on the
     element (`elementFromPoint`), not merely once it is visible. Modals and
     the mobile drawer open with a clip-path wipe; clicking a half-revealed
     modal button hits the scrim, which closes the modal. That was the deal
     test's one-in-five flake. Call `waitForDialog` before typing into a
     modal.
   - Toasts sit top-right, over the masthead's buttons. Both Toasters set
     `mobileOffset` as well as `offset`: sonner reads `mobileOffset` below
     600px, and without it the sign-in toast covered the admin menu button
     (the only way to change page on a phone) for four seconds. The admin
     layout test taps that button while the toast is still up.
   - `startStack` refuses to run if 5055 or 5199 is already taken, and
     `stopStack` waits for the kill to finish. Without both, a run could
     silently test the previous run's still-dying servers.
4. **Phone verification is unreachable.** `/verify-phone` (Twilio OTP) is
   routed, but nothing links or redirects to it: VerifyEmail ends without
   sending anyone there, and nothing reads `isPhoneVerified`. Either wire
   it in after email verification (and decide what it gates), or delete the
   page and the route. A product decision, so left as is.
5. **Deposits still change hands in cash.** Nothing on the platform holds,
   escrows or settles one — the UI now says so at every point (see below),
   but if a renter never gets their deposit back the only recourse is the
   dispute button and a moderator. That is the same as a sale going wrong,
   and it is the honest limit of a marketplace that never touches money.

### Known, not a bug
- **The scam-score heuristic rarely reaches the `pending` threshold (70) in
  practice.** `calculateScamScore` (`server/src/utils/scamScore.js`) caps at
  45 (urgent keywords) + 10 (zero price, not marked free) = 55 without a
  `categoryAvgPrice`, which nothing currently passes in from
  `listing.controller.js`. Not fixed here — flagging it because
  `PendingListings` was built and verified against seeded data rather than
  a listing that reached `pending` through the real create flow.

---

## Reference

- **`docs/testing.md`** — the server test suite, how to run it and how to
  add to it
- **`docs/client-summary.md`** — what the client app has, in brief
- **`docs/admin-summary.md`** — admin state and build order, in brief
- Design spec: `docs/design-system.md`
- Project conventions, API shape, models: `CLAUDE.md`
- Server auth: `server/src/routes/auth.routes.js`,
  `server/src/controllers/auth.controller.js`,
  `server/src/middleware/collegeEmail.js`
