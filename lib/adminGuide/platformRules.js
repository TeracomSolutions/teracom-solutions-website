const platformRules = `
The **Platform rules** page (System > Platform rules) is the one place to see every rule and setting put in place to keep the website safe and cheap to run, so nobody has to remember them.

### Website hosting (Coolify) now

Read from Coolify, which builds and hosts the website, each time the page opens, so it shows what is really there, even if someone changed it in Coolify directly:

- **Website application**: whether it is running, the addresses it serves, the repository and branch it builds, and whether the commit is passed to the build (so the Connections deployment card can show it).
- **Latest deployment**: its state, commit, when it finished and the change it carried.

Press **Read again** to ask Coolify straight away; otherwise it is at most two minutes old. It needs the Coolify card on Connections to be set up.

### Settings made on purpose

Grouped by where they live (website hosting, website code, the backend, other Teracom systems, follow-ups). Each says what it does, why it was set, where it is changed and when. Examples: the website on our own Coolify server, product pages built on each visit, the store catalogue kept 30 minutes, the Cloudflare check and the uptime checker.

Every new setting of this kind is added to this list in the same change that makes it.

### Scheduled jobs

Everything that runs by itself on a timetable, grouped: checks that keep the website working, website and store upkeep, search, marketing and leads, backups and the server, other Teracom systems, and the reminders in Robert's Claude app. Each says what it does, when it runs, where it is set and, where the job keeps one, when it last ran. Every new scheduled job or reminder is added here in the same change.

### Website check

Every hour, and within 15 minutes of each new website release, the backend loads the home page, store, search, cart, contact and brands, plus a different sample of product, category and brand pages each time, both as a visitor and as a signed-in customer. A page fails when it does not load properly or takes more than 8 seconds twice.

- A failure turns the Dashboard's **Live website check** tile red and emails the staff alert address; another email follows when the pages load again.
- The tab lists every page checked last time, its answer and how long it took. **Check now** runs it straight away (about a minute).

### Asking Tera

Ask Tera "what rules are in place?", "why are scrapers blocked?" or "how is the website hosted?" from any page and it reads this page.
`;

export default platformRules;
