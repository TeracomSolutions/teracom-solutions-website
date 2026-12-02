// The console's own version history: what changed in the staff console (the front end of the
// backend), newest first, in plain English. Every change that reaches the console adds an entry
// here and a new top version, the same way the backend's CHANGELOG.md does. The About page shows
// this list next to the backend's, because the two are released separately.

export const CONSOLE_VERSIONS = [
  {
    version: '1.82.0',
    date: '2026-12-02',
    notes: [
      'Sales > Research: example topics to click and Where to look (Amazon US, Australia and UK, eBay, TikTok, AliExpress, Temu, Etsy, Kickstarter and Indiegogo, Reddit, trend lists). Each run shows where it looked and each source says which place it came from (needs backend 1.100.0).',
    ],
  },
  {
    version: '1.81.1',
    date: '2026-12-02',
    notes: [
      'Store checkout asks for the bank\'s security check (3D Secure) on every card payment, not only from $500 (backend 1.99.1 holds any order where it did not pass).',
    ],
  },
  {
    version: '1.81.0',
    date: '2026-12-02',
    notes: [
      'Order page: Refunds. Pick the items and freight, say why, and Create refund and credit note makes the credit note in Zoho. Approve refund in Stripe sends the money back to the card (the amount comes from the backend, never more than is left), then the refund is recorded against the credit note in Zoho. Cancel refund voids the credit note (needs backend 1.99.0).',
    ],
  },
  {
    version: '1.80.1',
    date: '2026-12-01',
    notes: [
      'Store: a product with no stock and no supplier date now says just Out of stock (and still cannot be bought); with a supplier date it says Out of stock: due <date>.',
    ],
  },
  {
    version: '1.80.0',
    date: '2026-11-30',
    notes: [
      'Store: a product with no stock and no supplier date cannot be bought (the button says Out of stock and the checkout refuses it). A product with no stock but a supplier date can be bought once the customer ticks, in the cart, that they accept the wait; the order email lists those items.',
    ],
  },
  {
    version: '1.79.0',
    date: '2026-11-30',
    notes: [
      'Store: a product with no stock says Out of stock: due <date> when the supplier gives a date, otherwise Out of stock: usually ships in <the usual wait set on the Business profile>, on the tile, the product page and the cart line (needs backend 1.97.0).',
    ],
  },
  {
    version: '1.78.0',
    date: '2026-11-30',
    notes: [
      'Supplier Ordering details: Send purchase orders to, chosen from the people on the supplier\'s Zoho account; purchase orders name that person in Zoho and are emailed to them (needs backend 1.96.0).',
    ],
  },
  {
    version: '1.77.0',
    date: '2026-11-30',
    notes: [
      'Order page, Supplier purchase orders: In Zoho now shows the purchase order as Zoho holds it (lines, freight, GST, total, delivery address, notes, attachments), so it can be checked before Send to supplier (needs backend 1.95.2).',
    ],
  },
  {
    version: '1.76.1',
    date: '2026-11-30',
    notes: [
      'Connections: the text on each card wraps inside the card; the Zoho Books redirect address no longer pushes the card text over the Stripe card.',
    ],
  },
  {
    version: '1.76.0',
    date: '2026-11-30',
    notes: [
      'Supplier Ordering details: Freight on each purchase order (for example $25), added as a Freight line; Connections, Zoho order flow: choose the freight account from the Zoho chart of accounts. Tick boxes on Ordering details now sit beside their labels (needs backend 1.95.0).',
    ],
  },
  {
    version: '1.75.0',
    date: '2026-11-30',
    notes: [
      'Order page, Supplier purchase orders: Update in Zoho rewrites a draft purchase order with the supplier settings (customer delivery address, notes, GST code, our delivery note), and Delivery note (PDF) opens our delivery note. Send to supplier no longer fails when clicked (needs backend 1.94.0).',
    ],
  },
  {
    version: '1.74.3',
    date: '2026-11-30',
    notes: [
      'Connections, Zoho order flow: choose the GST code for purchase orders from the codes in Zoho Books. Zoho refused purchase orders without one (needs backend 1.93.2).',
    ],
  },
  {
    version: '1.74.2',
    date: '2026-11-30',
    notes: [
      'Order steps: What will be sent (What was sent once done) now reads in plain English: the customer, product, invoice lines, freight and payment, with the raw Zoho data tucked under Technical detail.',
    ],
  },
  {
    version: '1.74.1',
    date: '2026-11-30',
    notes: [
      'Sales > Orders: opening an order no longer shows Something went wrong (the status colour was not loaded and the delivery address was shown as raw data).',
    ],
  },
  {
    version: '1.74.0',
    date: '2026-11-30',
    notes: [
      'Sales > Research: find products selling well overseas, see whether eBay Australia, Amazon Australia and our store have them, and get CJ Dropshipping and AliExpress matches with cost, shipping and our price. Runs on our own AI model (free); Make draft adds an unpublished draft for Store > Marketplace (needs backend 1.93.1).',
    ],
  },
  {
    version: '1.73.0',
    date: '2026-11-29',
    notes: [
      'System > Connections, Search and marketing: Amazon (Selling Partner API) card with Help steps from Amazon\'s developer pages (needs backend 1.92.0).',
    ],
  },
  {
    version: '1.72.1',
    date: '2026-11-29',
    notes: [
      'Left menu: Sales and Store no longer open a list of their pages; use the tabs across the top of each page. The menu is one line per area.',
    ],
  },
  {
    version: '1.72.0',
    date: '2026-11-29',
    notes: [
      'System > Connections, Advertising: Connect buttons for Google Ads, eBay, Pinterest, LinkedIn, Snapchat, Reddit and TikTok. Save the app\'s ID and secret on the card, press Connect, sign in and approve: the lasting token is saved for you. Each card shows the Redirect URI to register (for eBay, the RuName\'s auth accepted URL), and its Help lists the steps (needs backend 1.91.0).',
    ],
  },
  {
    version: '1.71.1',
    date: '2026-11-29',
    notes: [
      'System > Connections: a Help button with setup steps on the Meta Pixel, Network folder, Backup NAS, Voice, Web search, ABN Lookup, marketplace supplier and advertising cards, each taken from the provider\'s own documentation (linked under Checked against). Cards that also have their own page now show Open Backups, Open Marketplace or Open Advertising instead of a second Edit button.',
    ],
  },
  {
    version: '1.71.0',
    date: '2026-11-28',
    notes: [
      'Store > Pricing: Cap at RRP. Tick supplier feeds or brands and press Save Cap at RRP: their prices never go above the supplier\'s RRP (and never below cost plus GST). Nothing is capped until something is ticked (needs backend 1.90.0).',
    ],
  },
  {
    version: '1.70.1',
    date: '2026-11-28',
    notes: [
      'Website Data no longer opens a list of its pages in the left menu: its tabs across the top do that. On Website Data > Indexing the In Google, Seen not added, Not found by Google and other tiles now show their names and numbers in white instead of black.',
    ],
  },
  {
    version: '1.70.0',
    date: '2026-11-28',
    notes: [
      'Store > Pricing: Make prices live automatically. Tick Prices updated on a schedule and choose how often (every day, 2 days, 3 days, week or 2 weeks) and the hour; it does what Make prices live now does, and the card shows the next and last run (needs backend 1.89.0).',
    ],
  },
  {
    version: '1.69.0',
    date: '2026-11-28',
    notes: [
      'Customers see Your orders on their account page (/account): each order\'s number, date, items, delivery, total, tracking number once shipped, and where it is up to in plain words (confirming payment, paid and being prepared, ordered from our supplier, shipped). Matched by their account or email; nothing about Zoho, suppliers, costs or the fraud check is shown (needs backend 1.88.0).',
    ],
  },
  {
    version: '1.68.4',
    date: '2026-11-28',
    notes: [
      'Sales > Orders, Import paid orders from Stripe: set the days to look back and press Find missing orders to list the paid website orders that are in Stripe but not here (date, customer, items, total), then press Import on the one you want. Clear list hides the rest. No Stripe login needed.',
    ],
  },
  {
    version: '1.68.3',
    date: '2026-11-28',
    notes: [
      'Sales > Orders, Import paid orders from Stripe: paste one order\'s Stripe payment ID (pi_...) and press Import this order to add only that order. Importing every missing order in a period is now Import all missing orders, and asks first.',
    ],
  },
  {
    version: '1.68.2',
    date: '2026-11-28',
    notes: [
      'Help > Guide (the console manual, with its Contents) has a new chapter, Every console page: how to get to each page, what it is for, what it shows, where its information comes from and who can open it, written from the same register as Where to find everything. The console assistant reads it too, and the build fails if a page is missing from it.',
    ],
  },
  {
    version: '1.68.1',
    date: '2026-11-28',
    notes: [
      'The console assistant knows every page: Sales, Orders, an order\'s page, Discount codes, Marketing and Marketplace now have ? help, and the guide covers how orders arrive (recorded and emailed to sales), the website\'s tools (Estimator, Server Builder, cost comparisons) and the server clock setting.',
    ],
  },
  {
    version: '1.68.0',
    date: '2026-11-28',
    notes: [
      'Connections: choose the accounting platform (Zoho Books, Xero, MYOB Business or QuickBooks Online). Only that platform\'s card shows, and the Zoho order flow card only for Zoho Books.',
      'Xero, MYOB Business and QuickBooks Online can be connected like Zoho Books: Help on each card has the steps from the platform\'s own developer site, the card shows the Redirect URI to enter there, then Edit, Save and Connect. Test names the connected organisation or company (needs backend 1.86.0). Sending orders to them is not built yet.',
    ],
  },
  {
    version: '1.67.0',
    date: '2026-11-27',
    notes: [
      'Sales > Orders: Import paid orders from Stripe. Adds any paid website order that is in Stripe but missing here (orders paid before 27 November never reached the backend because the Stripe signing secret was wrong). Orders already here are left alone, new ones get the card fraud check, nothing is emailed.',
    ],
  },
  {
    version: '1.66.1',
    date: '2026-11-27',
    notes: [
      'Sales > Orders: an order the card fraud check held (for example paid without the bank\'s security check) shows a red shield and On hold next to the customer, with the reason when you point at it. Do not ship it until the hold is released on the order (needs backend 1.85.1).',
    ],
  },
  {
    version: '1.66.0',
    date: '2026-11-27',
    notes: [
      'Supplier Ordering details: Find in Zoho. Type part of the supplier name, press Find in Zoho, and click Use this one next to the right vendor; the Zoho vendor name and ID (and the purchase order email, when empty) are filled in for you. No more copying IDs out of Zoho (needs backend 1.85.0).',
    ],
  },
  {
    version: '1.65.2',
    date: '2026-11-26',
    notes: [
      'Every paid website order now shows in Sales, whether or not the order flow is switched on; the switch only holds back the Zoho steps. Before this, orders were only handed to the backend when ORDER_FLOW_FORWARD was set in Vercel, which it never was (needs backend 1.84.0).',
    ],
  },
  {
    version: '1.65.1',
    date: '2026-11-25',
    notes: [
      'Every paid website order is now emailed to the Sales email on System > Business profile, with the customer, delivery address, reference, items, delivery, total and a link to the payment in Stripe. It does not depend on the order flow being switched on (needs backend 1.83.0).',
    ],
  },
  {
    version: '1.65.0',
    date: '2026-11-24',
    notes: [
      'Snapchat joins the social networks. Connections > Social has a Snapchat card: save the Client ID and Client secret of a Snap Business Manager OAuth app, then Connect Snapchat to sign in as the business (Snap must allowlist the app for its Public Profile API first; the steps are under Help on the card). Snapchat is also a channel on Social > Posting: one picture or one MP4 video, posted as a 24-hour Story with a one-line caption and the link as a sticker. The footer shows a Snapchat icon when its link is set (needs backend 1.82.0).',
    ],
  },
  {
    version: '1.64.1',
    date: '2026-11-20',
    notes: [
      'System > Business profile, Server clock: pick the time source from a list of common ones (Australian NTP pool, Cloudflare, Google, Ubuntu) or type any name or address, such as the office router. Saving sets the server\'s own clock to follow it, not only the clock check (needs backend 1.81.0).',
    ],
  },
  {
    version: '1.64.0',
    date: '2026-11-20',
    notes: [
      'System > Reports: report on anything in the platform (41 kinds of data across selling, customers, the store, the website, marketing, AI and the system). List rows with chosen columns, or group and total them (dates by day, week, month, quarter or year); filters, date ranges, sort, up to 5,000 rows, CSV download, saved reports and 15 ready-made ones (needs backend 1.80.0).',
    ],
  },
  {
    version: '1.63.0',
    date: '2026-11-20',
    notes: [
      'System > Business profile: the social links are no longer listed twice; every card is the same width and fields line up across each row (label, box and help on the same lines). The Server clock card takes up to three NTP servers (for example the office router) that the clock check asks, and says what the server\'s own clock syncs from (needs backend 1.79.0).',
    ],
  },
  {
    version: '1.62.1',
    date: '2026-11-20',
    notes: [
      'Website header: Teracom AI is a menu that jumps to each main part of the Teracom AI page (Departments, Savings, Compare, Industry packs, Memory, How it starts, Capabilities, Why, Responsible AI, Security), plus the savings calculator and the store; the phone menu lists the same.',
    ],
  },
  {
    version: '1.62.0',
    date: '2026-11-20',
    notes: [
      'System > Platform rules: the rules and scheduled jobs are thin one-line rows with search and an area filter; click a row for the detail. Administrators can edit the wording of any rule or job, reset an edit, and add or remove their own rules (needs backend 1.78.0). Editing the record does not change the setting itself.',
    ],
  },
  {
    version: '1.61.1',
    date: '2026-11-20',
    notes: [
      'Teracom AI page: the Departments section is a short vertical list (name, one line on what it does, Savings and Details links) instead of large cards; extension packs fold away under their heading.',
    ],
  },
  {
    version: '1.61.0',
    date: '2026-11-20',
    notes: [
      'Teracom AI page: a Compare section sets a team (people and Departments, with three examples) against Claude, ChatGPT and Grok. Chat subscriptions per person (Claude Pro, Max, Team; ChatGPT Plus, Business), pay-per-token APIs (Claude Sonnet 5.5 and Fable 5.2, OpenAI GPT-6.2 Sol and Astra, xAI Grok 4.7) for a light, steady or heavy day, and a day bar showing time lost waiting for a 5-hour limit to reset. Every price is from the provider\'s own page, dated and linked (lib/aiPlanPrices.js); Grok subscriptions are left out because xAI\'s pages did not list them.',
    ],
  },
  {
    version: '1.60.0',
    date: '2026-11-20',
    notes: [
      'Security review fixes. The one-product checkout takes subscriptions only (hardware goes through the cart, with freight, 3D Secure, the delivery address and the card-risk check). Stripe checkouts are acted on only once paid, including delayed payments when they clear. Files opened from the console Files page and Assistant chats open in the page only when they are pictures or PDFs; anything else downloads, sandboxed. /g//other-site no longer redirects off the site. Customer sign-in, sign-up and sign-out, and order feedback, only from the site itself; visit beacons and order feedback are rate limited; draft forms take previews only from signed-in staff; the software check verifies the staff session first; growth paths cannot reach other endpoints; estimates have a size cap and a save limit; the public status page no longer shows the last commit message.',
    ],
  },
  {
    version: '1.59.0',
    date: '2026-11-20',
    notes: [
      'Estimator at /tools/estimator, behind the free sign-in: a customer splits a job into sections, picks materials from the store only (at their own price, shown ex GST), adds labour hours at their rate and a markup, and sees totals with GST and their margin. Estimates are saved to their account (store prices checked again on every open and save; a product no longer sold is flagged). The Proposal tab drafts a PDF in the customer\'s business name with scope, inclusions, exclusions, payment, terms and an acceptance block, never showing their costs. Materials can be added to the cart, downloaded as CSV, or sent to Sales to quote. Linked from /tools and the sitemap.',
    ],
  },
  {
    version: '1.58.0',
    date: '2026-11-19',
    notes: [
      'Server builder adds Dell PowerEdge: T160, T360, R360, R470, R570 and T560, with options from Dell\'s Technical Guides and Dell\'s order codes read from its Australian configurator (named options where Dell shows no code). Servers are grouped by maker; Dell redundant power supply pairs and controller-specific chassis codes are handled. The tool is now called HPE & Dell Server Builder.',
    ],
  },
  {
    version: '1.57.0',
    date: '2026-11-19',
    notes: [
      'New free tool on the website: HPE Server Builder (/tools/server-builder). Visitors build an HPE ProLiant DL20, ML110, DL320, DL380 or ML350 option by option, checked against HPE\'s QuickSpecs rules, and get a parts list with HPE part numbers to send for a quote. No prices. The backend checks each server\'s QuickSpecs weekly and flags any new version for review.',
    ],
  },
  {
    version: '1.56.0',
    date: '2026-11-19',
    notes: [
      'Product comparisons on the website now need a free account, like the design tools: everyone sees what each comparison covers, and signing in or joining shows the full table.',
    ],
  },
  {
    version: '1.55.0',
    date: '2026-11-19',
    notes: [
      'Product comparisons: new CCTV camera brand comparison (19 brands) and access control comparison (Gallagher, Inner Range, Tecom, ICT, LenelS2, ASSA ABLOY, Salto, Genetec Synergis). Big comparisons open with the first eight products, with Show all.',
    ],
  },
  {
    version: '1.54.1',
    date: '2026-11-19',
    notes: [
      'Product comparisons on the website scroll with the page instead of in a box: when every column fits, the product names stay under the site header as you scroll down; on narrower screens the table only scrolls sideways, with a slim scroll bar.',
    ],
  },
  {
    version: '1.54.0',
    date: '2026-11-19',
    notes: [
      'New Resources > Product comparisons: side-by-side product tables for the website (Resources > Product Comparisons), starting with the VMS comparison of Milestone XProtect, Genetec Security Center, Nx Witness, Hanwha Wisenet WAVE and AXIS Camera Station Pro, 5 and Edge. Add a product with its maker\'s page and the AI fills every row from the maker\'s own pages, with sources; every product is checked again weekly and each change is listed with the old wording.',
    ],
  },
  {
    version: '1.53.1',
    date: '2026-11-18',
    notes: [
      'Business profile: favicon upload, main brand colour, and links to Facebook, Instagram, LinkedIn, YouTube and the Google Business Profile, all filled in for Teracom.',
    ],
  },
  {
    version: '1.53.0',
    date: '2026-11-18',
    notes: [
      'New System > Business profile: who this website belongs to (names, ABN, business type, what it does and sells, customers, contact and alert emails, logo, the assistant\'s and robots\' names, currency, tax rate and other taxes, and the time zone). Emails, the AI\'s writing, the lead finder\'s sender details, the time zone and the tax rate in the backend now all read from it instead of being written into the code.',
    ],
  },
  {
    version: '1.52.0',
    date: '2026-11-18',
    notes: [
      'Sales opens on a one-screen snapshot: four headline cards (sales inc and ex GST, orders, average order) showing the change in dollars or orders as well as the percentage, the sales trend against the period before, orders per day, new and returning customers, top products, carts and checkouts, and the latest orders. Click any card or Details on a panel to open its full figures, which now sit in folding sections below.',
    ],
  },
  {
    version: '1.51.0',
    date: '2026-11-17',
    notes: [
      'Platform rules now has three tabs: Rules, Scheduled jobs (everything that runs by itself on a timetable, with when it runs and when it last ran, including the reminders in Robert\'s Claude app) and Website check.',
      'New live website check: every hour and soon after each website release, the home page, store, search, cart, contact, brands and a rotating sample of products, categories and brands are loaded as a visitor and as a signed-in customer. A failure turns the new Dashboard tile red and emails staff. Check now runs it straight away.',
      'Fixed: signed-in customers got an error page on every product page.',
    ],
  },
  {
    version: '1.50.0',
    date: '2026-11-17',
    notes: [
      'New System > Platform rules page: every rule and setting put in place to keep the website safe and cheap to run, in one place. The Vercel firewall rules, blocked addresses and how long deployments are kept are read live from Vercel; below them each setting made on purpose says what it does, why, where it is changed and when. Tera can answer "what rules are in place?" too.',
      'The menu on the left has Collapse all and Expand all at the top, to roll every heading up or open them all.',
    ],
  },
  {
    version: '1.49.0',
    date: '2026-11-15',
    notes: [
      'Resources has a new Home banner tab for the banner at the top of the public home page: set how long each slide stays (dwell time) and how many slides, edit, reorder, add or rest the Teracom slides (wording, picture, buttons), choose which industries\' news fills the rest, and show, hide or speed up the scrolling news line. Save and the home page shows it straight away.',
    ],
  },
  {
    version: '1.48.0',
    date: '2026-11-15',
    notes: [
      'New Dashboard page (under Overview in the menu): one tile per area with a green, amber or red light, why in one line and a few numbers, so you can see the platform is healthy and where to look. Click a tile to open that area. It checks again every minute.',
      'Tera now knows which page you are on: ask "what is this page?" or "what needs doing here?" from the floating Tera and it answers about that page. Ask "is everything healthy?" and it reads the Dashboard lights.',
    ],
  },
  {
    version: '1.47.1',
    date: '2026-11-15',
    notes: [
      'Memory page: a gap between Refresh and each box, so the boxes no longer touch.',
    ],
  },
  {
    version: '1.47.0',
    date: '2026-11-15',
    notes: [
      'Backups: every backup now also holds the website code (the website and console, and the backend, with every branch and commit), and the Backups page and guide say so.',
    ],
  },
  {
    version: '1.46.0',
    date: '2026-11-15',
    notes: [
      'New Backups page (System > Backups): everything in the console (every setting and Connection, the database with the Assistant\'s memory, chats and skills, the server settings and the uploaded files) backed up to the Synology once a week or every day, or with Back up now, locked with your backup passphrase. Shows the last and next backup, what goes in, and every backup with its files and steps.',
      'Connections: a Backup NAS card in Storage for the Synology\'s address, shared folder, user, password and the backup passphrase.',
    ],
  },
  {
    version: '1.45.0',
    date: '2026-11-14',
    notes: [
      'Leads: the lead finder. Find leads runs saved searches (a kind of business in the places you list) that read businesses\' own websites and keep the email addresses they publish with where each was found; Businesses lists them best fit first with the reasons; Emails holds the AI\'s short first emails to read, change and approve; Lead finder settings has sending on or off (off to start), the daily limit and hours, the sender details and the Never email list.',
      'Every email carries our name, ABN and address, where we found their address and a one-click unsubscribe; replies become enquiries. ABN Lookup can be added on Connections (Leads group).',
    ],
  },
  {
    version: '1.44.0',
    date: '2026-11-14',
    notes: [
      'Tera on every console page: click Tera for the Assistant chat, drag Tera anywhere (it stays put). It carries on the same conversation as the Assistant page, and hides on that page.',
      'Everything in a chat is kept: the page each message came from, the files attached (download them again from the chat) and, under each reply, What it did: every step the Assistant took and what came back. The Assistant can search and read every earlier chat, including ones removed from the list, so it does not forget.',
    ],
  },
  {
    version: '1.43.1',
    date: '2026-11-14',
    notes: [
      'Leads: one short line per enquiry with even columns; click a line to open the message, contact details, Mark contacted and Tera\x27s draft reply.',
    ],
  },
  {
    version: '1.43.0',
    date: '2026-11-14',
    notes: [
      'Forms: a new list of The forms at the top of the page (all five, live or preview only, and whether changed). View opens a form on the website; Open shows it in the console with a preview beside it.',
      'Administrators can change a form there: the page text, section headings, questions, help text and choices, Must answer, Hide, new questions, the sentence customers tick and the agreement clauses. Save puts it on the website within a minute; Put back as built removes the changes. Clause changes get a new change number, recorded on every signed form.',
    ],
  },
  {
    version: '1.42.0',
    date: '2026-11-14',
    notes: [
      'Advertising (Selling): make paid ads from the store\'s products for Google Shopping, Facebook and Instagram, eBay (listings with Promoted Listings) and Pinterest, with the ad text written by the AI. Each is sent to the platform switched off; Go live switches it on.',
      'TikTok, LinkedIn, Snapchat and Reddit campaigns made in their own ads managers can be brought in to pause, change budgets and watch; Microsoft Advertising, Amazon, X, Gumtree, marketplaces, directories and any other paid promotion have their spend recorded by hand.',
      'Monthly limits for all advertising and for each platform: nothing goes live without one, and Go live or a higher budget is refused past it. Every hour the spend is read and campaigns pause themselves at a limit, when a product runs out or drops below cost, or when sales cost too much.',
      'Results: spend, clicks, sales, cost a sale and return on spend by platform and campaign, with a chart. Keys for each platform are on Connections in a new Advertising group.',
    ],
  },
  {
    version: '1.41.0',
    date: '2026-11-09',
    notes: [
      'Connections: each section on the Services tab folds up. Click a heading to open it; a closed heading still shows how many are connected and anything that needs attention.',
    ],
  },
  {
    version: '1.40.0',
    date: '2026-11-06',
    notes: [
      'Articles: Approve and schedule. An approved draft goes live at the next publishing time (days and hour you choose, Monday to Friday 9am to start) and waits on a new Scheduled tab.',
      'Articles: optional sharing. Tick email list, LinkedIn, Facebook, Instagram or X and approving also schedules a Post it update for the same time, linking the article.',
      'Articles: Approve straight from the Draft list; Publish now and Unschedule on each article.',
    ],
  },
  {
    version: '1.39.2',
    date: '2026-11-06',
    notes: [
      'Articles: See what the next batch would draft lists the headlines the weekly drafts would pick if they ran now, and when they next run.',
    ],
  },
  {
    version: '1.39.1',
    date: '2026-11-06',
    notes: [
      'Industry news: Edit now opens the details right under the row (it opened below the whole list, off screen).',
      'Industry news: an industry can have more websites besides its main publication (up to 6), each with its own Test feed.',
    ],
  },
  {
    version: '1.39.0',
    date: '2026-11-06',
    notes: [
      'Resources has tabs: Documents, Industry news and Articles.',
      'Industry news: the publications behind the website\'s Industry news page, editable here (show or hide, reorder, add, backup feed, filters, Test feed).',
      'Articles: draft Teracom\'s own articles from industry news headlines (one now, or a weekly batch when switched on), edit them and publish them to the website. Nothing publishes by itself.',
    ],
  },
  {
    version: '1.38.2',
    date: '2026-11-06',
    notes: [
      "About: PyMuPDF (AGPL) is gone from the backend; the signed form PDFs are made with ReportLab (BSD) and manuals are read with pypdf (BSD), so the list has no licence left to worry about apart from Tera's model, kept by Robert's decision.",
    ],
  },
  {
    version: '1.38.1',
    date: '2026-11-06',
    notes: [
      "About: the note on Tera's model now records Robert's decision to keep Qwen2.5 3B for research and customer questions.",
    ],
  },
  {
    version: '1.38.0',
    date: '2026-11-06',
    notes: [
      "About: Open-source software and outside services. Everything the website, console and backend are built with (version, licence and what it does here), the server software, Tera's language models and the outside services, with two licences to look at: Tera's current model (non-commercial only) and PyMuPDF (AGPL).",
    ],
  },
  {
    version: '1.37.1',
    date: '2026-11-05',
    notes: [
      "Scout, Growth tools: the text stays inside each card; a long address wraps instead of pushing the card into the next one.",
    ],
  },
  {
    version: '1.37.0',
    date: '2026-11-05',
    notes: [
      "The menu down the left matches the Global platform's: no scroll bars beside it (a long menu still scrolls with the wheel), and its right edge drags to make it wider or narrower (200 to 420 px), remembered in this browser; double-click the edge to put it back.",
    ],
  },
  {
    version: '1.36.0',
    date: '2026-11-05',
    notes: [
      "Scout, Growth tools: Google Business Profile. Save the Google client ID and secret on its card, press Connect Google once, and the listing's reviews show with Reply (posted on Google), plus Post an update to the listing. All fourteen growth tools are now built.",
    ],
  },
  {
    version: '1.35.0',
    date: '2026-11-05',
    notes: [
      "Scout, Website Research: recurring, active and history tasks are one slim line each, 10 a page (10 to 100); a target shows on one line and opens in full when clicked.",
      "Scout, Growth tools: area pages, projects (with photos), answered questions and newsletter issues are written and published from their cards, with Write a draft with AI; the questions tool drafts answers from Tera's unanswered questions and Google searches; review requests email customers a few days after their order ships; the newsletter drafts each month's issue for you to send. Price comparison feeds list the Microsoft Shopping and Australian comparison feed addresses. An open card now takes the full width.",
      "Website: /areas, /projects and /questions (with Google's FAQ data) show what is published while each tool is on, and the sitemap lists them; /feeds/comparison.csv for the comparison sites.",
    ],
  },
  {
    version: '1.34.0',
    date: '2026-11-05',
    notes: [
      "Scout: Growth tools tab. Fourteen tools to help the website get found and chosen, each off until you switch it on, with its settings, last report and Run now. Working now: instant indexing (IndexNow, with its key file on the website), the rich results check, page speed, internal links, the keyword rank tracker, competitor watch and the business listings check. The others are being built next and already have their switches.",
    ],
  },
  {
    version: '1.33.0',
    date: '2026-11-05',
    notes: [
      "Marketplace suppliers: small tiles for the suppliers you use; Add a supplier lists the rest, Australian ones first (Dropshipzone, Wefulfil, Dicker Data drop shipment, Leader, Ingram Micro, Bluechip, Dropship Central) then overseas. Opening a tile shows its set-up page: what it is, where it ships from, how it connects, links to open an account and to its documentation, the key, Test, Connect, Use this supplier and Take off my list.",
    ],
  },
  {
    version: '1.32.0',
    date: '2026-11-05',
    notes: [
      "Resources: a progress bar under Check shows how far a check has got (pages read, then documents downloaded) and how fast it is going.",
      "Resources: a check that fails or finds nothing now says why in plain words, for example when a manufacturer's bot protection (Cloudflare, Imperva) turns the checker away, and each website's page shows What the last check saw: every page read, the site's answer, its links and PDFs, and a note.",
      "Resources: a Publish button on each website's row puts every collected document not yet on the website onto the Resources pages, and new finds follow automatically.",
    ],
  },
  {
    version: '1.31.0',
    date: '2026-11-05',
    notes: [
      "Support: What Tera learns. Tick whether Tera takes in every store product and the suppliers' price lists, and every brand or only the brands you tick (with a search box). The next library rebuild uses it.",
      "Support: conversations show 5 at a time (5, 10, 20 or 50) and the unanswered questions 10 at a time.",
      "Tera's settings (draft replies, Tera's own model on this server first, the cloud cap, the product study and the manufacturers' websites) moved to AI Connections, AI assistant for the front end, Tera's settings tab, with the other AI and model settings. Support links to them.",
    ],
  },
  {
    version: '1.30.0',
    date: '2026-11-05',
    notes: [
      "Photos & text: a lookup that missed says why (what was searched, which pages were opened and what each said, such as a 403), with What was tried under it. When the manufacturer has no page, a best guess from another site is offered, marked with that site, for you to check. Pick another picture the page offered, or Choose a photo to upload your own. Use Tera puts a product live with Tera standing in for the photo, and the store shows Tera on any product without one. The list shows 20 at a time (10 to 100) and the buttons have room.",
    ],
  },
  {
    version: '1.29.0',
    date: '2026-11-05',
    notes: [
      "Freight: the section headings (Our own rate, Size and weight, Australia Post, StarTrack) sit inside their boxes, and Try a quote keeps its six boxes on one line.",
      "Needs review: the views, a selection bar (how many are selected, Select all, Select this page, Leave selected out, Import selected anyway) and each row's Import anyway and Leave out buttons are spaced and grouped; the list shows 20 rows at a time (10 to 100).",
    ],
  },
  {
    version: '1.28.0',
    date: '2026-11-05',
    notes: [
      "Long lists start short: 20 rows by default, with 10, 20, 50 or 100 per page and Previous and Next. First in Pricing: the Price check list (every problem product, not just the first 300) and the price list, and in the Catalog, so the markup sections are a short scroll away.",
    ],
  },
  {
    version: '1.27.0',
    date: '2026-11-05',
    notes: [
      "Forms: Where forms go, under the list. The customer always gets their copy; Teracom's copies go to the places listed for all forms (to begin with, Robert's email) or to a form's own list: email addresses, the network folder (each form in its own folder with the signed PDF, files and answers) or, for the 24/7 Monitoring sign-up, the Teracom AI Global Platform. Each form shows Where it went, with the result of every place and Send again.",
      "Connections: Network folder, under Storage: the NAS or file server, the shared folder, a folder inside it and a user that may write there, with a Test that writes and removes a small file.",
    ],
  },
  {
    version: '1.26.0',
    date: '2026-11-05',
    notes: [
      "Forms: every form customers fill in and sign on the website, newest first, with filters and search. Each form shows its answers, attached files, the terms version accepted, the signature and the signed copy (PDF), with a status (New, In progress, Done, Cancelled) and notes; changes go in the audit log. New Forms permission section.",
    ],
  },
  {
    version: '1.25.0',
    date: '2026-11-02',
    notes: [
      "Assistant code changes: a request whose pull request has been merged or closed now shows Merged or Closed. proxy.js (Next 16's new name for middleware.js) and the new config files are protected from code requests.",
    ],
  },
  {
    version: '1.24.0',
    date: '2026-11-02',
    notes: [
      "Major upgrades: Next.js 16, Stripe 23 (server), Stripe.js 10 and the Stripe React form 7, ESLint 9 with the new rule format, TypeScript 6. ESLint 10 and TypeScript 7 wait until Next and typescript-eslint support them.",
      "Fixed: attaching pictures or files to the Assistant failed for every file (a counter that could not change); the Next 16 build found it.",
    ],
  },
  {
    version: '1.23.1',
    date: '2026-11-02',
    notes: [
      "Website packages updated within their versions (Stripe payment form, icons, Node types, Playwright) and the qs security advisory cleared; no visible change.",
    ],
  },
  {
    version: '1.23.0',
    date: '2026-11-01',
    notes: [
      "Connections > Software: what the website and its backend run (server, Python, PostgreSQL, Node, cloudflared and every package), with the version in use, the newest release and any published security advisory. The backend checks itself daily; Check now checks both.",
    ],
  },
  {
    version: '1.22.0',
    date: '2026-10-31',
    notes: [
      "Departments: every area of the console now shows the Department it belongs to (Executive, Sales, Marketing, Operations, Customer, Technology and Protection, or a Shared Platform Service) on Where to find everything and under About this page; Help > Getting started lists them. The last operating-system wording is gone.",
    ],
  },
  {
    version: '1.21.0',
    date: '2026-10-26',
    notes: [
      "Prices follow the markup even above the supplier's RRP; visitors see the RRP or the highest tier price, whichever is higher. The price check lists products above the RRP for a look.",
    ],
  },
  {
    version: '1.20.1',
    date: '2026-10-26',
    notes: [
      "Assistant: one chat window like Claude or Copilot, with the chats on its left, the conversation in a centred column and the message box fixed at the bottom.",
    ],
  },
  {
    version: '1.20.0',
    date: '2026-10-26',
    notes: [
      "Store > Pricing > Price check: every live product's price for every tier is worked out again and compared with the markups (below cost, held to RRP, no markup, no cost), with the list and a CSV. It runs each time you press Make prices live now, and with Check prices now.",
    ],
  },
  {
    version: '1.19.0',
    date: '2026-10-26',
    notes: [
      "Store > Brands: Add a brand (name and website) puts it on the website straight away and looks for its logo; Delete brand removes one with no products in the store.",
    ],
  },
  {
    version: '1.18.1',
    date: '2026-10-26',
    notes: [
      "Help guide brought up to date: the menu on the left, saved Assistant chats and Memory, the Social tab on Connections, and Customer feedback on Marketing.",
    ],
  },
  {
    version: '1.18.0',
    date: '2026-10-25',
    notes: [
      "Marketing > Customer feedback: the recommend score customers give after paying (0 to 10), their comments, how many went on to review us on Google, and the Google review link the order-complete page offers.",
    ],
  },
  {
    version: '1.17.1',
    date: '2026-10-25',
    notes: [
      "A copy of the console for another business names its own server in the help (Luneva: VM 105) instead of Teracom's VM 101.",
    ],
  },
  {
    version: '1.17.0',
    date: '2026-10-25',
    notes: [
      "Assistant: every chat is saved and listed down the left like the Global platform's chat (newest first, search, rename, remove), and New chat starts a fresh one.",
      "Assistant memory: short notes it keeps from earlier chats and reads in every new one, so it learns how the business works. Add your own or forget one under Memory; passwords and keys are never kept.",
      "Sign-in page: the picture shows whole instead of being cropped.",
    ],
  },
  {
    version: '1.16.1',
    date: '2026-10-25',
    notes: [
      "The logo moved to the top of the menu on the left, with the menu straight under it; the bar above each page keeps Where to find, Help and View website.",
    ],
  },
  {
    version: '1.16.0',
    date: '2026-10-25',
    notes: [
      "The menu moved from the top to the left-hand side, like the Global platform: areas under the headings Selling, Customers, Website, AI and System, each heading rolls up, and Sales, Store and Website Data open into their own pages. What is rolled up is remembered on your computer. On a phone the menu sits behind a Menu button.",
    ],
  },
  {
    version: '1.15.0',
    date: '2026-10-25',
    notes: [
      "Connections has two tabs: Services, and Social, where the LinkedIn, Facebook, Instagram, X and YouTube accounts moved from Social > Accounts.",
      "Each social network card has a Help button with the exact steps to get its credentials, checked against LinkedIn's, Meta's and X's own instructions (X is now pay-per-post from prepaid credits; Facebook needs pages_manage_metadata too).",
    ],
  },
  {
    version: '1.14.3',
    date: '2026-10-25',
    notes: [
      "Help > Luneva: going online: the Vercel steps now match the live dashboard (Domains is in the project's left-hand menu; add luneva.com.au as a redirect to www first).",
    ],
  },
  {
    version: '1.14.2',
    date: '2026-10-25',
    notes: [
      "Help > Luneva: going online now follows the current Cloudflare, Vercel and Crazy Domains instructions, with the Access protection set up before the tunnel.",
    ],
  },
  {
    version: '1.14.1',
    date: '2026-10-25',
    notes: [
      'Help: Luneva: going online, the call sheet for putting Luneva\'s admin console online (Teracom\'s console only).',
    ],
  },
  {
    version: '1.14.0',
    date: '2026-10-25',
    notes: [
      'A new sign-in page: one of the website\'s photos beside the form, a different one each day, with the sign-in on the right. A copy of the console for another business shows no Teracom picture.',
    ],
  },
  {
    version: '1.13.1',
    date: '2026-10-25',
    notes: [
      'A copy of the console run for another business on its own address (ADMIN_ONLY=true) shows only the console: public website pages go to the console and the website\'s other API calls are not found.',
    ],
  },
  {
    version: '1.13.0',
    date: '2026-10-25',
    notes: [
      'Sales: Carts and unfinished checkouts shows saved carts of signed-in customers, abandoned value, the products left behind most and expired or failed checkouts, with a CSV. Off until an Administrator switches it on after the privacy policy covers it.',
    ],
  },
  {
    version: '1.12.1',
    date: '2026-10-25',
    notes: [
      'Operator permissions: the tick boxes sit beside each section name and the form uses the full width.',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-10-25',
    notes: [
      'Account > Operator permissions: make named permission sets with a tick box per section and Read only or Read and write, including parts of Store, Website Data and Connections, then give a set to any Limited access user under Users.',
    ],
  },
  {
    version: '1.11.2',
    date: '2026-10-25',
    notes: [
      'Account permissions: Marketing and Website code changes can each be set to No access, Read only or Read and write for a Limited access user, and Marketing is hidden from the menu for someone without it.',
      'Coupons now obey the Coupons permission: Read only may look but not create or change codes, and No access cannot open them.',
    ],
  },
  {
    version: '1.11.1',
    date: '2026-10-25',
    notes: [
      'Connections: Stripe and Cloudflare Turnstile no longer drop back to Not checked yet. When their last check is more than a day old the page checks them again and keeps the answer.',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-10-25',
    notes: [
      'Marketing (new menu item): add the specials and offers that are on; they show in a banner across the website while they run, and a weekly specials update for customers and every social network is made in Social > Posting (off until you switch it on, and a draft to check unless Send it automatically is on).',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-10-25',
    notes: [
      'Orders: every order shows where it is up to, from Paid to Complete, as a strip on the orders list and in full on the order page, with times, Zoho links, problems and the button that moves it on. Filter by stage, or show only orders stuck for a day.',
      'Connections > Zoho order flow: a How the flow works list shows every stage ON, OFF or PREVIEW and what happens to the next paid order; new switches for Prices on items, Mark invoices sent and Send purchase orders; each switch says what off means.',
    ],
  },
  {
    version: '1.9.1',
    date: '2026-10-25',
    notes: [
      'Where to find everything fits the screen without scrolling sideways, and the Where to find, Help and View website links sit together at the top right.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-10-25',
    notes: [
      'Where to find everything (top right): every console page, how to get to it, what it shows and where the information comes from, with links.',
      'Every page has an About this page button with the same details and a link to its help.',
      'The Overview shows the latest changes under What\'s new.',
      'A new console page cannot be released without its entry in the page list.',
    ],
  },
  {
    version: '1.8.2',
    date: '2026-10-25',
    notes: [
      'Behind the scenes: every change is now checked in a real browser on a desktop and a phone, with screenshots; a page that loses its styling or spills off the screen stops the change.',
    ],
  },
  {
    version: '1.8.1',
    date: '2026-10-25',
    notes: [
      'The Overview page opens with a red wave behind the heading and Tera the mascot on the right (not on a copy of the console for another business).',
      'The logo at the top of the console is 30% bigger.',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-10-25',
    notes: [
      'The Overview blocks now match the top menu: the same areas in the same order, with new blocks for Audit log, Sales, Build progress and About (Help stays at the top right).',
      'The Overview page has colour behind the blocks.',
    ],
  },
  {
    version: '1.7.5',
    date: '2026-10-25',
    notes: [
      'A copy of the console for another business shows its own name in the Help guide from the first load, and the Assistant reads the help with that name.',
    ],
  },
  {
    version: '1.7.4',
    date: '2026-10-25',
    notes: [
      'The Help page for the Assistant describes the new chat window and the card that follows a front-end change request.',
    ],
  },
  {
    version: '1.7.3',
    date: '2026-10-24',
    notes: [
      'The page-not-found screen of a copy of the console for another business no longer carries the public site wording.',
    ],
  },
  {
    version: '1.7.2',
    date: '2026-10-24',
    notes: [
      'A copy of the console for another business no longer carries the public site header, footer or Ask Tera widget in its page source, and its share-image text uses the business name.',
    ],
  },
  {
    version: '1.7.1',
    date: '2026-10-24',
    notes: [
      'A copy of the console for another business now has that business name in every page title from the first load, not only after the page opens.',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-10-24',
    notes: [
      'The Assistant is a proper chat: replies are formatted (lists, code blocks with a Copy button, links), your messages sit on the right, the message box is a rounded composer at the bottom, and starting prompts are cards.',
      'Asking for a change to the website front end in the chat shows a card that follows the request from waiting to a pull request.',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-10-24',
    notes: [
      'About shows both the console versions and the backend versions, each with its own history of changes and a filter.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-10-24',
    notes: [
      'A copy of the console for another business (Luneva) can set its own name, logo, website link and staff sign-in domain; help, guide and page text then use that name instead of Teracom, and the page source carries no Teracom details.',
      'The AI Connections table is one line per provider; click a row for the key, the full status and the last message.',
      'The front end and back end AI lists refresh each other.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-10-23',
    notes: [
      'Assistant: ask for a change to the public website in plain English, either in the chat or in Code changes; OpenHands writes it, it is tested and arrives as a pull request.',
      'Security update: React 19.3.1, Node 22, packages installed without scripts.',
      'Admin Guide passages for Build progress, the two AI assistants, the Zoho switches, making prices live and the new audit events.',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-10-22',
    notes: [
      'Build progress page: where each build item stands, the coding factory, jobs with percent, time and tokens, sessions, and Up, Down, Do next and Do first to choose what is coded first.',
      'AI Connections is split into the AI assistant for the front end (Tera) and the back end, each with its own connections and governance rules; each connection and rule has a Used for setting.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-10-21',
    notes: [
      'Pricing: Make prices live now, with what changed, when prices last changed and when they were last made live.',
      'Connections: Zoho order flow switches (order flow, send to Zoho, preview or test mode, and a switch for customers, items, invoices, payments and purchase orders); the Zoho card steps now say to use a Server-based client.',
      'AI Connections: automatic checks with retries and Check all now.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-10-20',
    notes: [
      'About section: which version of the backend the console talks to, and the history of its changes.',
      'Marketplace: supplier search, drafts, approval and supplier orders, with CJ Dropshipping and AliExpress connectors, a spreadsheet import, and settings and keys on the Connections page.',
      'Audit log: filters by person, kind and date, search by name, CSV export and many more recorded events.',
      'Users and permissions: Limited access with No access, Read only or Read and write per section.',
      'Orders moved into Sales, with an Orders dashboard.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-10-19',
    notes: [
      'The console as it stood when versions began: store catalogue and pricing, supplier price lists, Scout, Resources, Leads, Social, Support (Ask Tera), website data, connections and the Assistant.',
    ],
  },
];

export const CONSOLE_VERSION = CONSOLE_VERSIONS[0];
