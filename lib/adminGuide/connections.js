const guide = `## Connections

Every outside service the website and console rely on, and the servers and computers we watch, on one page: what each one is for, whether it is working, and when it was last checked.

### How to get there

Click **Connections** in the main menu.

### What you see

The page has two tabs: **Services** (everything below) and **Social**, which holds the LinkedIn, Facebook, Instagram, X, Snapchat and YouTube accounts: the footer link for each and the credentials we post with. Each social card has a **Help** button with the exact steps to get that network's credentials. Posting itself is on the Social page.

A summary line at the top counts the connections in each state, with **Check everything** to test them all at once. Below it the connections are grouped:

| Group | What is in it |
|---|---|
| Servers and computers | This website server (VM 101), the database, and every server or PC that checks in, such as TeracomAI-UAT (VM 400) and its local AI model |
| Hosting and network | The website and its certificates, the backend API, Cloudflare, Cloudflare Turnstile, Coolify (the website's hosting) and this deployment |
| Accounts and payments | Zoho Books and Stripe |
| Store | Australia Post and StarTrack, and the supplier feeds |
| Search and marketing | Google Search Console, and Meta for Facebook and Instagram ads |
| AI | The voice Tera and the Assistant speak with |
| Email | The mail server that sends password resets and alerts |

Each card shows the connection's state, what the last check found, and when it ran:

- **Connected** (green): the last check worked
- **Needs attention** (amber): working, but something should be done, such as a Stripe key still in test mode, a certificate within two weeks of expiry or a disk over 85% full
- **Failing** (red): the last check did not work; the message says why
- **Not set up** or **Not checked yet** (grey): no key yet, or press **Test**
- **Set up** (grey): set, but there is nothing here to test

AI providers are on **AI Connections**, so they are not repeated here.

### Buttons on a card

- **Test** checks that connection now and keeps the result
- **Edit** is on every card:
  - Zoho Books, Cloudflare, Coolify, Stripe and Cloudflare Turnstile: their keys, with the steps to get each one
  - Voice: the voice engine, the Azure key and region, which Azure voice, the speed and a monthly limit on characters. **Hear it** plays a sample
  - Email sending: first choose the **Method**. *Mail server with password* asks for the mail server, port, secure connection, login and sender. *Microsoft 365 through Microsoft Graph* asks for the Tenant ID, Client ID, Client secret (never shown back), From address and From name of an app registered in Microsoft Entra, and hides the mail server boxes. Microsoft 365 is switching off password sign-in for SMTP, so use Graph for a Microsoft 365 mailbox; the card's status says when to switch. Saved here, these replace the server settings file; **Use the server settings** goes back to it
  - Website server, Database, Website and certificates, and Backend API: when the card turns amber or red (disk, database size, certificate days left) and the address checked. **Reset to defaults** puts them back
  - A server or PC that checks in: its name, kind, how often it checks in and notes
  - Australia Post and StarTrack, and Supplier feeds: open the Freight or Data Feeds page
  - This deployment has no Edit: it shows the commit Coolify is running

### Keys

Keys typed here are stored encrypted on the backend and never shown again; the card shows only the last four characters. To change a key, paste the new one and click **Save**. Leaving a key box blank keeps the saved key. **Remove keys** clears them all for that connection.

Stripe and Turnstile keys are the website's own: after **Save** they are also written into this website's application in Coolify (its Environment Variables), the website is redeployed, which takes a few minutes, and the key is tested. The message after Save says whether the key reached the website and how the test went. The card itself shows what the running website has, so it changes once the redeploy finishes. The Coolify card needs its token and this website's application uuid first; it refuses an application that does not serve this website's address.

### Tera's voice

The **Voice (Tera speaking)** card in the AI group controls how Tera and the Assistant sound when they read an answer aloud.

- **browser** (the starting setting): each visitor hears the voice built into their own browser. It costs nothing, but it differs from device to device and can sound robotic. The page picks an Australian voice when the device has one, and prefers the natural-sounding kinds.
- **azure**: a natural Australian voice from Microsoft Azure Speech, the same for everyone. It needs a Speech resource in Azure and its key.

To switch to the Azure voice:

1. Click **Edit** on the Voice card and follow the steps shown to make a Speech resource in the Azure portal in the Australia East region and copy its key.
2. Paste the key into **Azure Speech key**, set **Voice engine** to azure, pick an **Azure voice** (Natasha is the default) and a speaking speed, and click **Save**.
3. Click **Test**: the card turns green when Azure answers, and shows how many characters have been spoken this month. Click **Hear it** to listen.

The monthly limit keeps the bill in check: once that many characters have been spoken in a month, or if Azure does not answer, visitors hear their browser voice instead. A sentence spoken before is kept, so saying it again costs nothing. Only signed-in people can hear the Azure voice, the same people who can ask Tera.

**Hear it** speaks a sample the way visitors will hear it and says which voice answered. **Browser voice to prefer** is optional: type part of a voice name, such as Natasha, to choose that voice when the browser offers it.

### Meta (Facebook and Instagram ads)

The Meta card connects the website to Facebook and Instagram advertising. With a **Pixel ID** saved, every public page loads the Meta pixel: it reports page views, products viewed, add to cart, checkout started, purchases, enquiries and phone or email clicks, so Meta can show ads to the right people and say which ads led to sales. Staff pages are never reported. With the **Conversions API access token** saved too, purchases and enquiries are also sent from our server, so they still count when a browser blocks the pixel; Meta counts the two copies once. Email addresses and phone numbers are scrambled (hashed) before they leave.

To set it up, in Meta Business Suite:

1. Open **Events Manager**, click **Connect data sources**, choose **Web**, name it (for example Teracom website) and create it. Skip the partner and code steps: the website does that part.
2. Copy the ID shown for the new pixel or dataset into **Pixel ID** here and click **Save**.
3. In Events Manager, open that dataset's **Settings** tab, find **Conversions API** and click **Generate access token**. Paste it into **Conversions API access token** and click **Save**, then **Test**.
4. To watch events arrive, copy the code from the dataset's **Test events** tab into **Test event code**; clear it again when done, or real events are only shown as tests.

Product catalogue for shop ads: in **Commerce Manager**, open the catalogue (or create an Ecommerce one), go to **Data sources**, **Add items**, **Data feed**, choose a scheduled feed and give it https://www.teracomsolutions.com.au/feeds/meta-catalog.xml, set to update daily, currency AUD. It lists the same products as the Google Shopping feed, with special and clearance prices as sale prices. Then connect the catalogue to the pixel in the catalogue's **Settings**.

Ad spend, audiences and the ads themselves are set in Meta Ads Manager, not here.

### Connecting Zoho Books

1. Click **Edit** on Zoho Books and follow the steps shown to create a Server-based client (not a Self Client, which has no redirect address) in the Zoho API Console for your data centre. Use the redirect address shown on the card, exactly as written.
2. Paste the **Client ID** and **Client secret**. The **Organisation ID** is a different number (Zoho Books, Settings, Organization Profile); for testing use the ID of your test sandbox. Click **Save**.
3. Click **Connect to Zoho Books**, sign in to Zoho and approve access.
4. Zoho sends you back here and the card turns green with the organisation's name.

**Connect again** repeats the sign-in, for example after the Zoho client changes. Saving a different Client ID or Client secret disconnects the old one.

### Zoho order flow switches

Under the connection cards, the **Zoho order flow** card sets what the website may do in Zoho Books when an order is paid. Everything is off until you turn it on.

- **Order flow on**: record paid orders and run the Zoho steps. Off means nothing happens.
- **Send to Zoho**: off means every step is only previewed and nothing reaches Zoho.
- **Mode**: Preview (nothing is sent) or Test (the Zoho test organisation only). Live mode is not set here: it is a server setting.
- **How the flow works**: every stage from Paid to Complete in order, each marked ON, OFF or PREVIEW from the switches, with one sentence on what happens to the next paid order.
- **Freight account for purchase orders**: the cost account from your Zoho chart of accounts that the Freight line on purchase orders is booked to (for suppliers with freight set). Reading the accounts needs Zoho's permission: if it says so, press **Connect again** on the Zoho Books card and approve.
- **GST code for purchase orders**: the tax code Zoho puts on every purchase order line, chosen from the codes in your Zoho Books (Zoho refuses a purchase order without one). It is kept for each Zoho organisation.
- **What it may create in Zoho**: a switch each for Customers, Items, Prices on items, Create invoices, Mark invoices sent, Payments, Create purchase orders and Send purchase orders. Each switch says what happens when it is off: the record is shown as would have sent, nothing reaches Zoho. Prices on items, Mark invoices sent and Send purchase orders follow the switch they were split from until you set them. Automatic sending of purchase orders per supplier stays locked.

Every change is recorded in the Audit log as Zoho order flow settings changed.

### Software

The **Software** tab lists everything the website and its backend run, so you can see what is there and whether it is current:

- **Backend (server)**: the operating system, Python, PostgreSQL, Node and cloudflared on the server, then every package the backend uses.
- **Website and console**: the Node version the website runs on, then every package in the website's package.json.

For each one you see the version in use, the newest release, and its state: **Security advisory** (red, with a link to each published advisory), **Newer version available** (amber), **Up to date** (green) or **Could not check**. Advisories come from the public OSV database (osv.dev). The backend checks itself once a day; **Check now** checks both straight away. A newer version is not always urgent: updates are tested before they go live.

### Watching a server or computer

1. Under Servers and computers click **Add a server or computer**.
2. Give it a name, pick its kind and how often it checks in, and click **Add**.
3. Copy the line shown and paste it on that machine:
   - Windows 10, 11 or Server 2019 and later: in an administrator Command Prompt or PowerShell
   - Linux: with sudo crontab -e
   - Any monitoring tool: send a POST to the address shown
4. Click **Done**. The card turns green at its first check-in.

The line is shown only once. If it is lost, click **New check-in address** on the card and paste the new line; the old one stops working. A machine turns red when it misses two check-ins in a row. **Remove** stops watching it.

This server and the database are checked every time the page opens: disk space, memory, load and how long since the last restart.

### Accounting platform (Zoho Books, Xero, MYOB, QuickBooks)
- At the top of the **Services** tab, **Accounting platform** says which one the business uses. Only that platform's card shows under **Accounts and payments**, and the **Zoho order flow** card shows only when Zoho Books is chosen.
- To connect any of them: open the card's **Help** for the exact steps on that platform's developer site, enter the **Redirect URI** shown on the card there, copy the Client ID (MYOB calls it the API key) and secret, then on the card press **Edit**, paste them, **Save**, and press **Connect**. You sign in on the platform and come back connected; **Test** names the organisation or company.
- Xero: developer.xero.com/app/manage, an Auth Code app. MYOB: ask MYOB for API access, then my.myob.com.au > Developer > Register App; also enter the company file login. QuickBooks: developer.intuit.com, an app with the QuickBooks Online Accounting scope; Production keys appear after Intuit approves its questionnaire.
- Sending website orders to Xero, MYOB or QuickBooks is not built yet; the order flow works with Zoho Books.
`;

export default guide;