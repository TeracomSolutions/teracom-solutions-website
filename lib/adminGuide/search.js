export default `## Website Data

Who visits the website, and how Google shows it, with what to do to get more visitors. Everything on this page comes from Google Search Console, which you connected under **Connections**, and from Google Analytics. Without the Google connection those tabs say so and show nothing.

### How to get there

Click **Website Data** in the main menu. It has nine tabs: **Overview**, **Visitors**, **Opportunities**, **Titles**, **Indexing**, **Health**, **Shopping**, **Analytics** and **Redirects**.

### Overview

The first tab shows how the website is doing in Google.

| Figure | Meaning |
|--------|---------|
| Clicks from Google | People who clicked the website in Google's results. |
| Times shown in Google | How often the website appeared in results, whether or not anyone clicked. |
| Click rate | Clicks as a share of the times shown. |
| Average position | Where the website appears: 1 is the very top, and 1 to 10 is page one. Lower is better. |

Each figure is the last 28 days against the 28 days before, so you can see whether it is going up or down. The charts show each week since July, which is where a drop after the move to the new website, and the recovery after it, shows up. Below them, **Where to look next** counts what is waiting on the other tabs, and the devices and countries people searched from are listed under that.

Google's figures arrive about two days late. The page pulls them once a day by itself; **Refresh** pulls them again now.

### Visitors

This tab shows how many people visit the website and where they come from, from our own records.

**Tabs**

- 7 days
- 30 days (default)
- 90 days

These tabs let you switch between different periods of data. Clicking one updates the page with that time range.

**Stats Summary**

Below the tabs are three summary cards showing:

1. **Page views** - how many times people loaded web pages
2. **Daily visitors** - people, each counted once per day, added up over the period. Someone who comes back on another day counts again on that day, so this is not the number of different people. The anonymous visitor code changes daily on purpose, for privacy
3. **Views per visitor** - average number of page views per daily visitor

Each card shows a change compared to the previous period, like for example +15% vs previous 450.

**Charts**

Below the summary stats are two charts showing daily trends:

- Page views chart
- Visitors chart

Each chart has these features:

- Thin rounded bars for each day
- Hover tooltips showing exact numbers
- Toggle between chart and table view using "Show chart" or "Show table" button
- Grid lines and labels for easy reading

**Tables**

The rest of the page shows these tables:

- Top pages
- Where visitors came from
- Countries
- Devices
- States and regions

Each table shows how many times people viewed pages, how many daily visitors came from that source, and a share column showing the percentage.

### Opportunities

Lists of places where the website can earn more visitors, biggest first. Each shows the extra clicks a month it could earn.

| List | What it finds |
|------|---------------|
| One push from page one | A search where a page sits at position 4 to 20. The figure is what it would earn at position 3. Better content on the page, more links to it and a better title all help. |
| Shown but not clicked | A page Google shows often that few people click. Usually its title or description is not what people were looking for. |
| Weak or missing pages | A search people make where the website shows at position 20 or lower. A page or an article for it may be missing. |
| Rising searches | Searches Google showed the website for more in the last 28 days than the 28 before. |
| Falling searches | Searches it showed the website for less. |

On **Shown but not clicked**, press **Suggest a better title** on a row. The AI writes a new title and description from only what the page says and the searches people used to find it, and the suggestion appears on the Titles tab.

### Titles

The title and description of a page are what Google shows in its results. Wording that matches what people searched earns more clicks. This tab is where you approve, change or set aside the wording suggested for a page. Once approved, the website uses it in place of the one the page was built with, within about five minutes.

| Tab | What it holds |
|-----|---------------|
| Waiting for a yes | Suggestions. Look at these. |
| Live | Titles the website is using now. |
| Set aside | Suggestions you did not want. |

Titles can be changed for product, category, brand, service, monitoring and article pages and the home page.

### Indexing

A page that Google has not added to its index can never be found in a search. This tab lists every page of the website with Google's own verdict on it.

| State | Meaning |
|-------|---------|
| In Google | Google has the page and can show it. |
| Seen, not added | Google found the page and chose not to add it yet. Pages with no photo or little text often wait here. |
| Not found by Google | Google does not know the address yet. The sitemap and links from other pages help it find them. |
| Problem | Google could not use the page: not found, a server error or access refused. |
| Duplicate | Google thinks the page copies another and shows the other. |
| Left out | Kept out of Google on purpose, by a noindex tag or robots.txt. Product pages with no photo or very little text are kept out until they have them. |
| Moved | The address sends visitors to another page. |
| Not checked yet | Waiting for its turn. |

Google allows 2,000 page checks a day, so the website uses 1,800 of them and covers every page over a few days, then checks each again every week. The number above the list shows how many were checked today.

### Health

Once a week the website checks every page of itself the way Google does, and lists what is wrong. It needs nothing from Google and works even if the Google connection is not set up.

| Kind of problem | What it means |
|-----------------|---------------|
| Page does not load | The page answered with an error, or did not answer. |
| Links to a page that does not work | A link on the page leads to an address that answers with an error. |
| No title, no description | Google makes up its own wording. |
| Title or description too short or too long | Google cuts a title off at about 65 characters and a description at about 160. |
| Same title or description as another page | Pages that look alike compete with each other in Google. |
| No main heading, more than one | A page should have one main heading. |
| Pictures without a description | Google and screen readers cannot read the picture. |
| No canonical address, or one that points elsewhere | Google may show a different address from the one you wanted. |
| In the sitemap but sends visitors elsewhere, several redirects in a row | The sitemap should list only addresses that load on their own. |
| Slow to load | The page took more than three seconds. |
| Product page missing price data | Google Shopping and rich results need the price in the page's product data. |
| Kept out of Google on purpose | Expected for product pages with no photo or description yet. |

The boxes along the top count the pages with each kind of problem; click one to list only those pages. Under them the list gives each page, what is wrong with it and how long it takes to load. For a title or description problem, **Suggest a better title** asks the AI for new wording, which waits for your yes on the Titles tab.

### Shopping

The store's products can be sent to Google Merchant Center as a product feed, so they can appear in free Google Shopping listings.

The Shopping tab shows how many store products there are, how many are ready to send and why the others are not.

| Kind of problem | What it means |
|-----------------|---------------|
| No photo | Google needs a photo of the product. |
| No description | Google needs a description of at least 40 characters. |
| No brand | Google needs the brand. |
| No price | The product has no price above zero. |
| Barcode number is not valid | The barcode number fails its check digit, so it is left out of the feed; this is for information only. |
| No barcode number | Google matches the product by brand and part number only; for information only. |
| Name longer than 150 characters | Google shows 150 characters, so the feed cuts it; for information only. |

Only products that are physical goods with a photo, a description, a brand and a price go into the feed.

The feed is at the address shown at the top of this tab (https://www.teracomsolutions.com.au/feeds/google-shopping.xml) and refreshes itself every hour.

Prices in the feed are the public prices including GST.

A product with stock shows as in stock. One without stock shows as available on backorder with the supplier's delivery date, or as out of stock when the supplier has given no date, because the store does not sell it then.

The **What Google says** section at the top of the tab shows what Google Merchant Center reports about the feed: how many products are approved, waiting for Google and not approved, the reasons Google gives, the products we need to fix and where Google gets the feed from. Google is read once a day; press **Ask Google now** to read it again.

When a product is held back for a reason we can fix (such as a missing detail), it is listed under **Products we need to fix**. Products that only say Google is still checking need no action.

Products without a photo or description can be fixed by Photos and text under Store.

### Analytics

The Analytics tab shows how shoppers use the store, from Google Analytics, pulled once a day (Pull the figures now pulls them again).

#### The four numbers at the top

These show the last 28 days against the 28 before.

| Figure | Meaning |
|--------|---------|
| Visits | How many people visited the store. |
| Visitors | How many different people visited the store (a person can visit more than once). |
| Orders | How many orders were placed. |
| Sales | The value of all the orders. |

#### From product to purchase

These show how many visitors go through each step, and what share of the step before.

| Step | What it means | Count | Share |
|------|---------------|-------|-------|
| Product views | People who looked at a product page |  |  |
| Added to cart | People who put it in their shopping cart |  |  |
| Started checkout | People who started the checkout process |  |  |
| Bought | People who placed an order |  |  |

A big drop shows where shoppers are lost.

#### Visit sources

These show how people found the store.

| Source | Visits | Orders | Sales |
|--------|--------|--------|-------|
| Google search |  |  |  |
| Direct |  |  |  |
| Email |  |  |  |
| Social |  |  |  |
| Other |  |  |  |

#### Pages that bring visits

These show what Google Search showed for each page (seen and clicks) beside its visits, orders and sales.

| Page | Seen | Clicks | Visits | Orders | Sales |
|------|------|--------|--------|--------|-------|
|  |  |  |  |  |  |

#### What people search for in the store

This shows what visitors searched for inside the store.

The first time it needs connecting once, and that tab shows the steps itself until it is connected.

### Redirects

Google still shows people addresses from the old website, and those pages no longer exist, so a visitor who clicks one sees "not found". This tab lists those old addresses and the page on this website each one now goes to. A redirect sends the visitor, and Google, from the old address to the new page, so the visit and the search ranking are not lost.

**Where the list comes from**

Once a week, and whenever you press **Search now**, the website asks Google which of its pages it showed people over the last 90 days, checks each one, and for every page that says not found it works out the page it belongs on:

- An old category or brand page goes to the category or brand of the same name.
- The old shop's own pages, such as Contact us, About us and Returns policy, go to their replacements.
- An old product page goes to the product whose part number people searched for to reach it, or to the brand's page when only the brand is clear.
- Old manuals and data sheets go to their brand's page, or to the manuals in Resources.
- Old FAQ pages and blog posts go to the Help centre or to the matching article in Resources.

Every guess is checked first: a redirect never points at a page that does not work.

**The tabs**

| Tab | What it holds |
|-----|---------------|
| Waiting for a yes | Guesses that are not close enough to go live by themselves. Look at these. |
| Live | Redirects that are on now, whether they went live by themselves or you approved them. |
| Rejected | Old addresses you set aside. They keep saying not found. |

The number beside each tab is how many redirects it holds.

**How sure each guess is**

| Label | Meaning |
|-------|---------|
| Sure | The old address is a category, a brand or one of the old shop's own pages. Goes live by itself. |
| Strong guess | The old address names a brand or category among other words, or people reached it by searching for a product's part number. Goes live by itself. |
| Brand page | People reached the old page by searching for a brand, so it goes to that brand. Goes live by itself. |
| Possible | A part number was in a less common search, so the match may be wrong. Waits for your yes. |
| General page | No closer match was found, so it goes to the Store or Resources. Waits for your yes. |

### Step by step

**To see how the website is doing**
1. Open **Website Data**. The Overview tab opens first.
2. Read the four figures along the top. A green arrow means better than the 28 days before, a red one worse.
3. Look at the weekly charts to see the trend.

**To get a better title for a page**
1. Open **Opportunities** and the **Shown but not clicked** list.
2. Press **Suggest a better title** on a row.
3. Open **Titles**. The suggestion is on the Waiting for a yes tab.
4. Press **Use this** to put it on the website, **Edit** to change the words first, or **Not this one** to set it aside.

**To write a title yourself**
1. Open **Titles**.
2. Type the page address, such as /store/cctv, and press **Suggest a title for this page**, or press **Edit** on any row and type your own.
3. A title is 15 to 65 characters and a description 70 to 160. Google cuts off anything longer.

**To see why Google does not have a page**
1. Open **Indexing**.
2. Click the number for the state you want, or pick it in the list. Each row says what Google reported and what it means.
3. For product pages with no photo or text, tick them and press **Find photos and text for the selected**. They go to Photos & text under Store, and once they have a photo and a description they can be added to Google.

**To ask Google to read the sitemap again**
1. Open **Indexing**.
2. Press **Tell Google about the sitemap**. The sitemap's status from Google shows above the list.

**To see what is wrong with the website's own pages**
1. Open **Health**. The boxes along the top count each kind of problem.
2. Click a box to list only the pages with that problem. Click it again to go back.
3. Press **Suggest a better title** on a title or description problem. The suggestion waits on the Titles tab.
4. Press **Check now** to check every page again straight away. It takes about ten minutes.

**To see which products are ready for Google Shopping**
1. Open **Website Data**, then the **Shopping** tab.
2. Read the three boxes at the top: how many products there are, how many are ready and how many are not.
3. Click a box under Stops a product going to Google to list only the products with that problem. Click it again to go back.
4. Fix the products that have no photo or description with Photos and text under Store.

**To start selling on Google Shopping (done once)**
1. Go to merchants.google.com and sign in with the Google account the business uses. Create the Merchant Center account for Teracom Solutions, Australia.
2. Verify and claim the website teracomsolutions.com.au when Google asks (Google gives the steps).
3. In Merchant Center open Products, then Feeds, and add a primary feed for Australia in English.
4. Choose the scheduled fetch option, paste the feed address from the top of the Shopping tab, and set it to fetch once a day.
5. Under Shipping and returns, set the shipping and returns that match the Teracom store, because the feed carries no shipping.
6. Wait for Google to review the products; the Diagnostics page in Merchant Center lists what it rejects and why.

**To connect Google Analytics (done once)**
1. Open the **Analytics** tab. It lists the steps and the address to use.
2. Open the Google Analytics Data API page in Google Cloud for the project and click Enable.
3. Open the Google Analytics Admin API page in the same project and click Enable.
4. In Google Analytics, open Admin, then Property access management, click the plus and add the address shown on the tab as a Viewer.
5. Back on the tab, press **Pull the figures now**. The figures appear after about a minute; press **Reload**.

**To look at old addresses waiting for a yes**
1. Open **Redirects**. The Waiting for a yes tab opens first.
2. Read down the list, starting with the most viewed at the top.
3. Click **Approve** on the ones that are right, **Change** on the ones that need a different page, and **Reject** on the ones that should be left alone.

**To approve many redirects at once**
1. Tick the redirects you agree with, or press **Select all**.
2. Press **Approve selected** (or **Reject selected**).

**To send an old address to a different page**
1. Press **Change** on its row.
2. Type the page on this website, starting with a slash, for example /store/cctv.
3. Press **Save**. The redirect turns on straight away.

**To turn a live redirect off**
1. Open the **Live** tab.
2. Press **Turn off** on its row. It moves to Rejected.

**To look again**
1. On Redirects, press **Search now**. It takes a few minutes. Press **Refresh** to see what it found.

### Things to know

- The titles and descriptions the AI suggests are written only from what the page says and what people searched. They never include a price, a number that is not on the page, or a boast like "best" or "cheapest"; anything that does is thrown away.
- A redirect you have approved, changed or rejected is never changed by a later search. Only the view and click figures are updated.
- Redirects are permanent (the website tells Google the page has moved for good), and take effect within about five minutes of being turned on.
- Google's figures are about two days behind, and a change to a title or a redirect takes days or weeks to show in Google's results.
- A General page guess is better than a dead end, but Google may treat many of them as "soft not found". Where you know the right page, use **Change**.
`;
