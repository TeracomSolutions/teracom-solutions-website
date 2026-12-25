const guide = `## Sales

What was sold, to whom, and what it earned, worked out from the live orders on the website. Test and simulated orders are never counted.

### How to get there

Click **Sales** in the main menu.

### What you see

The top of the page is a one-screen snapshot: four headline cards (sales with and without GST, orders, average order, each with the change in dollars or orders and as a percentage), the sales trend against the period before, orders per day, new and returning customers, the top five products, carts and checkouts, and the five latest orders. Click any card or a panel's **Details** to open its full figures below. Pick a period at the top (the last 7, 30 or 90 days, this month, last month, this year so far, or your own dates) and whether to compare it with the period before or the same dates last year; **Export this page of orders (CSV)** downloads the page of orders shown in the list at the bottom. Under **Details**, cards show orders, sales with and without GST, the average order, items sold, the margin (what is left after the supplier cost and any discount, before GST), discounts, freight, and orders from new and returning customers, each with the change against the comparison. Two charts show orders and sales over time. Tables show the best sellers by product, brand, category and supplier, and sales by state, coupon, freight and new versus returning buyers. The list at the bottom is every order in the period; search by name or email. Every table has a **Download CSV** button.

### Good to know

- Days are Melbourne days and money is in Australian dollars.
- The margin uses the supplier cost saved on each order line when it was sold. Lines with no cost are counted and mentioned on the card, not guessed.
- A card at the bottom lists what is **not tracked yet** (the visit-to-purchase funnel, refunds, device and traffic source). Those need extra tracking and are not shown as made-up numbers.
- **Carts and unfinished checkouts** (below the figures): the saved carts of signed-in customers (active, abandoned after an hour untouched, expired after 30 days, or became an order), the value left behind, the products left behind most, and checkouts that expired or whose payment failed, with a CSV of everything. Two switches turn the recording on; both are off until the privacy policy says carts and unfinished checkouts are kept. Expired checkouts also need the checkout.session.expired event switched on for the website's webhook in Stripe. Everything is removed after 90 days.

### Where each order is up to

Every order has a strip of eleven stages: Paid, Customer in Zoho, Products in the store and Zoho, Prices on the Zoho items, Invoice created, Invoice marked sent, Payment recorded, Supplier order raised, Supplier order sent, Shipped with tracking, and Complete. Marketplace supplier orders (CJ, AliExpress, Banggood) count as supplier orders.

- On **Sales > Orders** each order shows one mark per stage: green done, yellow waiting or preview only, red a problem, grey not started. Point at a mark to see the stage and its time. Use **At stage** to list the orders sitting at one stage, and **Stuck only** for orders where nothing has moved for a day.
- On an order's page, **Where this order is up to** lists every stage with its time, a link to the record in Zoho, any problem, and the button that moves it on (Prepare, Approve or Retry, or Open supplier orders).

### How orders arrive
- When Stripe says a website checkout is paid, the website records the order on **Sales > Orders** and emails it (customer, delivery address, reference, items, delivery, total and a link to the payment in Stripe) to the **Sales email** on System > Business profile. Both happen whatever the Zoho order flow switches say; the switches only decide whether the Zoho steps can be sent.
- Orders count on the dashboards from the day they were recorded. Real orders recorded while the Zoho flow is in Preview count as live sales; test-card and simulated orders never count.
- If no order email arrives after a sale, check the website's webhook in Stripe (Developers > Webhooks: deliveries should show 200) and that the Sales email is filled in.

### Import paid orders from Stripe
- On **Sales > Orders**, in the **Import paid orders from Stripe** box, set **Look back** (days) and press **Find missing orders**. It lists every paid website order in Stripe for those days that is not here yet: when it was paid, the customer, the items and the total. Nothing changes until you choose.
- Press **Import** next to the order you want. Only that order is added; it gets the card fraud check and no email is sent. **Clear list** hides the rest. Nobody needs to open Stripe.

### Orders on hold (card fraud check)
- An order whose card payment did not pass the bank's security check, or looks risky, shows a red shield and **On hold** next to the customer on **Sales > Orders**; point at it to see why. Do not ship it or order its stock yet.
- Open the order: it says **On hold: do not ship or order anything yet**. Check the payment in Stripe (and with the customer if unsure), then press **I have checked it: release the hold**. Until then none of its steps or purchase orders can be sent.

### Sales research (Sales > Research)
- Finds products selling well overseas that are hard to buy in Australia, and drop-ship suppliers for them. Type a **Topic** (for example home security; blank for anything) and press **Start research**. It takes a few minutes; the page updates by itself.
- A run searches the web (our own SearXNG) for overseas best-seller and trend lists, and our own AI model names the products. Each product then shows: **eBay Australia** (listings from Australian sellers, and in all), **Amazon Australia** (matching products and the best sales rank), **Our store**, and supplier matches from **CJ Dropshipping** and **AliExpress** with cost, shipping to Australia for the best match and our price at the Marketplace markup.
- The badge sums it up: **Not found in Australia**, **Few Australian sellers** (under 20 eBay listings from Australian sellers), **Already sold in Australia**, or **Australia not checked** when neither eBay nor Amazon is set up.
- It costs nothing. Paid AI is only used when **Use paid AI if our own model is not answering** is ticked for that run.
- The checklist at the top shows what is set up. eBay needs only the App ID and Cert ID on the eBay card (System > Connections, Advertising); Amazon needs the Amazon (Selling Partner API) card; suppliers need the CJ Dropshipping or AliExpress keys.
- **Make draft** adds that supplier product as an unpublished draft; approve it on Store > Marketplace before it can go live. Nothing is listed by the research itself.
- Before listing, check mains-powered products for the RCM mark and lithium batteries for shipping rules with the supplier.
- The last 10 runs are kept; **Delete** removes one (drafts already made stay).

### Supplier purchase orders: drop ship and our delivery note
- On the supplier (Store > Data Feeds, the supplier, Ordering details): **Drop ship** makes the purchase order's delivery address the customer (their Zoho contact) and puts the address in the notes; **Ship with our paperwork** adds your wording to the notes and attaches our delivery note (no prices) to the purchase order in Zoho, so it is emailed to the supplier with it.
- **Send purchase orders to** (Ordering details): pick the person on the supplier's Zoho account (for example your account manager). The purchase order names them in Zoho and is emailed to them.
- **Freight on each purchase order** (Ordering details): an amount ex GST added to every purchase order to that supplier as a Freight line; the supplier tells us if it is different.
- **In Zoho now** on each purchase order shows it exactly as Zoho holds it, read live: every line with price and GST (the freight too), the total, the delivery address, the notes and whether our delivery note goes with the email. Check it, then press **Send to supplier**. **Refresh** reads it again after a change in Zoho.
- **Delivery note (PDF)** on each purchase order opens our delivery note to check it.
- **Update in Zoho** rewrites a purchase order that is created in Zoho but not sent yet with the supplier's current settings, the GST code and the lines, and attaches our delivery note if it is not there. It is the only change the website may make to a record in Zoho.
- **Send to supplier** issues it and emails it to the supplier, with our delivery note attached when the supplier ships with our paperwork.
`;

export default guide;