// The set-up steps for every connection card (Admin -> Connections, its Social tab, and the accounting cards).
// Robert, 13 December 2026: "the instructions on how to set up each individual connection must be drawn from the
// manufacturer's / software developer's / service provider's own page ... real information, not guessing."
// Every entry names the provider pages it was written from and the date they were read; the test in
// lib/__tests__/connectionInstructions.test.js refuses an entry without an official source and a checked date.
// Pure (no React, no '@/' imports) so the plain Node test runner can load it.

export const CHECKED = '2026-12-13';

// Each provider's own domains. A source must sit on one of these (or a sub-domain of one).
export const OFFICIAL_DOMAINS = [
  'stripe.com', 'cloudflare.com', 'coolify.io', 'microsoft.com', 'zoho.com', 'xero.com', 'myob.com', 'intuit.com',
  'auspost.com.au', 'business.gov.au', 'amazon.com', 'google.com', 'facebook.com', 'ebay.com', 'pinterest.com',
  'tiktok.com', 'snap.com', 'reddithelp.com', 'x.com', 'cjdropshipping.com', 'aliexpress.com', 'synology.com',
  'searxng.org', 'serper.dev', 'tavily.com', 'brave.com',
];

export const INSTRUCTIONS = {
  stripe: {
    title: "Stripe (payments)",
    steps: [
      "In the Stripe Dashboard open the API keys page (dashboard.stripe.com/apikeys). Make sure you are in live mode, not sandbox mode, and copy the Publishable key (starts pk_live_).",
      "Select Create secret key. On Choose how you'll use this key, pick the option for building your own integration. On Assign permissions to your key, choose custom permissions and set only: Checkout Sessions Write, PaymentIntents Write, Charges and Refunds Write (refunds), Coupons Write, Subscriptions Read, Balance Read and Webhook Endpoints Read. Everything else stays None.",
      "On Name and review your key, name it Teracom website and select Create key. Copy the key (starts rk_live_) straight away: in live mode Stripe will not show it again.",
      "Open the Webhooks tab in Workbench (dashboard.stripe.com/webhooks) and select Create an event destination. Choose Your account, set the payload format to Snapshot, and tick only: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired, invoice.paid, invoice.payment_failed, customer.subscription.updated, customer.subscription.deleted.",
      "Select Continue, choose Webhook endpoint, select Continue and set Endpoint URL to https://www.teracomsolutions.com.au/api/webhooks/stripe. On the endpoint's page select Reveal secret and copy the signing secret (starts whsec_).",
      "On this card press Edit, paste the secret key, publishable key and signing secret, then Save and press Test.",
    ],
    note: "Stripe now recommends Thin payloads for new endpoints, but this site reads the full event, so the destination must be Snapshot. Write access includes Read, so you do not need to add Read separately.",
    sources: [
      { title: "API keys", url: "https://docs.stripe.com/keys", checked: CHECKED },
      { title: "API permissions reference", url: "https://docs.stripe.com/keys/permissions-reference", checked: CHECKED },
      { title: "Receive Stripe events in your webhook endpoint", url: "https://docs.stripe.com/webhooks", checked: CHECKED },
    ],
  },
  turnstile: {
    title: "Cloudflare Turnstile (spam check on forms)",
    steps: [
      "In the Cloudflare dashboard go to the Turnstile page.",
      "Select Add widget (or open the existing widget for this website).",
      "Widget name: Teracom website. Region: Rest of World (this cannot be changed later). Under Hostname management add www.teracomsolutions.com.au and teracomsolutions.com.au. Widget mode: Managed.",
      "Select Create, then copy the sitekey and the secret key. Keep the secret key private.",
      "On this card press Edit, paste the site key and secret key, then Save and press Test.",
    ],
    sources: [
      { title: "Create and manage widgets using the Cloudflare dashboard", url: "https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/", checked: CHECKED },
      { title: "Get started", url: "https://developers.cloudflare.com/turnstile/get-started/", checked: CHECKED },
    ],
  },
  cloudflare: {
    title: "Cloudflare (read-only DNS and tunnel status)",
    steps: [
      "In the Cloudflare dashboard go to My Profile > API Tokens (in the newer Settings view: User settings > API credentials > API tokens) and select Create token.",
      "Name it Teracom website read-only and choose Start from scratch.",
      "Add a Zone policy: Include, Specific zone, teracomsolutions.com.au, with the permission Zone Read. Add an Account policy: Include, the Teracom account, with the permission Cloudflare Tunnel Read. Do not add any Edit permissions.",
      "Optionally set a Token expiration. Select Continue to summary, check the Token Summary, then select Create token.",
      "Copy the token now (it is shown only once).",
      "On this card press Edit, paste the token, then Save and press Test.",
    ],
    sources: [
      { title: "Create API token", url: "https://developers.cloudflare.com/fundamentals/api/get-started/create-token/", checked: CHECKED },
      { title: "API token permissions", url: "https://developers.cloudflare.com/fundamentals/api/reference/permissions/", checked: CHECKED },
    ],
  },
  coolify: {
    title: "Coolify (website hosting and redeploys)",
    steps: [
      "Self-hosted Coolify only: an administrator opens Settings > Advanced and sets API access to Enabled.",
      "Switch to the team that owns this website, open Keys & Tokens > API Tokens in the sidebar and select New token.",
      "Description: Teracom console. Expires in: 1 year (or shorter). Permissions: read, write and deploy only (not root, delete or read:sensitive). Access: Selected projects, environments, or resources, and pick only this website's application.",
      "Select Create token, copy the value from the Copy your token window, then select Done. Coolify does not show it again.",
      "Open this website's application in Coolify and copy its uuid (the short code in the page address for that application).",
      "On this card press Edit, paste the token, the Coolify address (the address you open Coolify at) and the application uuid, then Save and press Test.",
    ],
    note: "Coolify's docs name the uuid as the application's identifier but do not say where it appears in the dashboard; the page-address step is not from an official page. The token must be pasted whole, including the part before the | sign.",
    sources: [
      { title: "API Tokens", url: "https://coolify.io/docs/core/security/credentials/api-tokens", checked: CHECKED },
      { title: "Permissions", url: "https://coolify.io/docs/api-reference/permissions", checked: CHECKED },
      { title: "Authorization", url: "https://coolify.io/docs/api-reference/authorization", checked: CHECKED },
      { title: "Update Envs (Bulk)", url: "https://coolify.io/docs/api/endpoints/applications/update-envs-by-application-uuid", checked: CHECKED },
    ],
  },
  // Two ways to send, picked with Method on the Edit form: the steps below (a mail server with a password), or
  // graph (Microsoft 365 through Microsoft Graph). Exchange Online turns SMTP password sign-in off by default
  // from the end of December 2026, so Graph is the way forward for Microsoft 365.
  email: {
    title: "Email sending",
    label: "Mail server with password (Microsoft 365 SMTP)",
    steps: [
      "Use a licensed Microsoft 365 mailbox for sending (for example a no-reply mailbox). If the From address is a different mailbox, give the sign-in account Send As permission on it.",
      "In the Microsoft 365 admin center go to Users > Active users, select that user, select Mail, then under Email apps select Manage email apps.",
      "Tick Authenticated SMTP and select Save changes.",
      "Check Security defaults is off in Microsoft Entra ID and basic authentication for SMTP is not blocked by an authentication policy; either one stops SMTP AUTH even with the tick on.",
      "On this card press Edit and enter: Host smtp.office365.com, Port 587, STARTTLS on, Username and Password of that mailbox, From address. Then Save and press Test.",
    ],
    note: "Microsoft limits SMTP AUTH to 30 messages a minute and 10,000 recipients a day, and says SMTP AUTH is off by default for organisations created after January 2020.",
    sources: [
      { title: "Enable or disable SMTP AUTH in Exchange Online", url: "https://learn.microsoft.com/en-us/exchange/clients-and-mobile-in-exchange-online/authenticated-client-smtp-submission", checked: CHECKED },
      { title: "How to set up a multifunction device or application to send email using Microsoft 365 or Office 365", url: "https://learn.microsoft.com/en-us/exchange/mail-flow-best-practices/how-to-set-up-a-multifunction-device-or-application-to-send-email-using-microsoft-365-or-office-365", checked: CHECKED },
    ],
    graph: {
      title: "Microsoft 365 through Microsoft Graph",
      steps: [
        "Pick the mailbox the website sends from (for example a no-reply mailbox). It must be a licensed Microsoft 365 mailbox.",
        "In the Microsoft Entra admin center go to App registrations and select New registration. Name it Teracom website, choose Accounts in this organizational directory only, leave Redirect URI blank and select Register.",
        "On the app's Overview page copy the Application (client) ID and the Directory (tenant) ID.",
        "Open API permissions, select Add a permission > Microsoft Graph > Application permissions, tick Mail.Send and select Add permissions. Then select Grant admin consent for your organisation.",
        "Open Certificates & secrets > Client secrets and select New client secret. Choose an expiry and select Add. Copy the Value straight away (not the Secret ID): it is shown only once.",
        "Limit the app to the sending mailbox with RBAC for Applications. In Exchange Online PowerShell run New-ServicePrincipal -AppId <Application (client) ID> -ObjectId <Object ID> -DisplayName \"Teracom website\". Take the Object ID from Enterprise applications in Entra, not from App registrations.",
        "Run New-ManagementScope -Name \"Teracom website sender\" -RecipientRestrictionFilter \"PrimarySmtpAddress -eq '<the sending mailbox>'\".",
        "Run New-ManagementRoleAssignment -App <Application (client) ID> -Role \"Application Mail.Send\" -CustomResourceScope \"Teracom website sender\".",
        "Back in Entra, open the app's API permissions and remove the Microsoft Graph Mail.Send permission. Left in place, it lets the app send as every mailbox, whatever the scope says.",
        "On this card press Edit, set Method to Microsoft 365 through Microsoft Graph, and enter the Tenant ID, Client ID, Client secret, From address (the sending mailbox) and From name. Then Save and press Test.",
      ],
      note: "Graph sends as the From address with POST /users/{From address}/sendMail. Test-ServicePrincipalAuthorization in Exchange Online PowerShell shows whether the scope covers a mailbox. Permission changes can take a while to apply, so if Test fails straight after set-up, try again later. Renew the client secret before it expires.",
      sources: [
        { title: "user: sendMail - Microsoft Graph v1.0", url: "https://learn.microsoft.com/en-us/graph/api/user-sendmail", checked: CHECKED },
        { title: "Role Based Access Control for Applications in Exchange Online", url: "https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac", checked: CHECKED },
      ],
    },
  },
  voice: {
    title: "Azure Speech (Tera's voice)",
    steps: [
      "In the Azure portal open the Create a Foundry resource page (portal.azure.com/#create/Microsoft.CognitiveServicesAIFoundry). Microsoft now uses this resource for Speech.",
      "On the Create page pick the Subscription and Resource group, set Region to Australia East, give it a Name, then select Review + create and create it.",
      "When it has deployed, select Go to resource, then Resource Management > Keys and Endpoint. Copy KEY 1.",
      "On this card press Edit, paste the key into the Azure Speech key box and set the region to match the resource (australiaeast for Australia East).",
      "Set Voice engine to azure, pick a voice, Save, press Test, then Hear it.",
    ],
    note: "Microsoft's Speech quickstart now links to 'Create a Foundry resource for Speech' rather than a separate Speech resource, and still uses the resource key plus region. The page did not mention a free F0 tier, so the old tier advice was dropped.",
    sources: [
      { title: "Create a Foundry resource - Foundry Tools", url: "https://learn.microsoft.com/en-us/azure/ai-services/multi-service-resource", checked: CHECKED },
      { title: "Speech to text quickstart - Foundry Tools", url: "https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-speech-to-text", checked: CHECKED },
    ],
  },
  zoho_books: {
    title: "Zoho Books",
    steps: [
      "Go to the Zoho API Console (api-console.zoho.com), sign in with the Zoho Books owner's login and click GET STARTED (or ADD CLIENT in the top-right corner if you already have clients).",
      "Choose Server-based (CREATE NOW). Client Name: Teracom website. Homepage URL: https://www.teracomsolutions.com.au. Authorized Redirect URI: https://www.teracomsolutions.com.au/api/admin/connections/zoho/callback exactly. Click CREATE.",
      "If your Zoho Books is on the Australian data centre (your Books address ends .com.au), open the client's Settings tab and switch on Australia; each data centre gets its own secret unless you tick Use the same OAuth credentials for all data centers.",
      "Copy the Client ID and, from the Client Secret tab (or SHOW CODE for the Australian data centre), the Client Secret.",
      "Find the Organisation ID in Zoho Books: open the drop-down showing your organisation's name and select Manage Organizations.",
      "On this card select Edit: paste the Client ID and Client Secret, set Data centre to match, enter the Organisation ID, Save, then select Connect to Zoho Books and accept.",
    ],
    note: "Zoho's OAuth page lists scopes per module (for example ZohoBooks.invoices.READ); there is no fullaccess scope on the page. Self Client has no redirect address and will not work for this card.",
    sources: [
      { title: "Register Your App | OAuth 2.0 - Zoho", url: "https://www.zoho.com/accounts/protocol/oauth-setup.html", checked: CHECKED },
      { title: "Multi DC Support | OAuth 2.0 - Zoho", url: "https://www.zoho.com/accounts/protocol/oauth/multi-dc.html", checked: CHECKED },
      { title: "OAuth | Zoho Books | API Documentation", url: "https://www.zoho.com/books/api/v3/oauth/", checked: CHECKED },
      { title: "Introduction | Zoho Books | API Documentation", url: "https://www.zoho.com/books/api/v3/introduction/", checked: CHECKED },
    ],
  },
  xero: {
    title: "Xero",
    steps: [
      "Sign in at developer.xero.com/app/manage with your Xero login and add a new app.",
      "When asked, choose Just my organisation (it connects only to Teracom's own Xero organisation).",
      "Enter the redirect URI https://www.teracomsolutions.com.au/api/admin/connections/xero/callback exactly (it must be https). You can add or change it later on the app's Configuration page.",
      "Copy the Client ID, then generate a client secret and copy it. Keep it private.",
      "On this card select Edit, paste the Client ID and secret, and Save.",
      "Select Connect to Xero, sign in, choose the organisation and allow access. Then select Test.",
    ],
    note: "The card asks for offline_access, accounting.invoices, accounting.payments, accounting.contacts and accounting.settings. All five are current; apps created on or after 2 March 2026 only get granular scopes, and the old broad accounting.transactions scope stops on 13 September 2027.",
    sources: [
      { title: "Getting started guide — Xero Developer", url: "https://developer.xero.com/documentation/getting-started-guide/", checked: CHECKED },
      { title: "The standard authorization code flow — Xero Developer", url: "https://developer.xero.com/documentation/guides/oauth2/auth-flow/", checked: CHECKED },
      { title: "Scopes — Xero Developer", url: "https://developer.xero.com/documentation/guides/oauth2/scopes/", checked: CHECKED },
      { title: "Granular Scopes FAQs — Xero Developer", url: "https://developer.xero.com/faq/granular-scopes", checked: CHECKED },
    ],
  },
  myob: {
    title: "MYOB Business",
    steps: [
      "On MYOB's Getting Started page click Submit your Application and complete the API access form. MYOB creates a my.MYOB login for you and invites you to a sandbox company file.",
      "Log in to my.MYOB (my.myob.com.au), click the Developer tab, then Register App.",
      "Enter the app name and the redirect URL https://www.teracomsolutions.com.au/api/admin/connections/myob/callback exactly, then click Register App.",
      "Copy the API key and API secret shown on the page.",
      "On this card select Edit: paste the key and secret, and enter the user name and password of the MYOB company file login the website should use, then Save.",
      "Select Connect to MYOB Business, sign in and choose the business (an admin must approve consent). Then select Test.",
    ],
    note: "The scopes the card asks for (sme-company-file, sme-company-settings, sme-sales, sme-purchases, sme-contacts-customer, sme-contacts-supplier, sme-inventory) are all on MYOB's current Granular Data Scopes list.",
    sources: [
      { title: "Getting Started | MYOB Developers", url: "https://developer.myob.com/api/myob-business-api/api-overview/getting-started/", checked: CHECKED },
      { title: "Authentication | MYOB Developers", url: "https://developer.myob.com/api/myob-business-api/api-overview/authentication/", checked: CHECKED },
      { title: "Granular Data Scopes | MYOB Developers", url: "https://developer.myob.com/api/myob-business-api/api-overview/granular-data-scopes/", checked: CHECKED },
    ],
  },
  quickbooks: {
    title: "QuickBooks Online",
    steps: [
      "Sign in at developer.intuit.com, select My Hub > App dashboard, select the app card with a + and follow the on-screen steps. Pick the accounting scope only.",
      "Open the app, select Keys and credentials, and under Redirect URIs add https://www.teracomsolutions.com.au/api/admin/connections/quickbooks/callback exactly. Do it under Production (and Development if you test with a sandbox).",
      "For the real company: under Keys and credentials > Production, select App Details and fill in every section (EULA and privacy policy URLs, host domain, launch, disconnect and connect URLs, categories, regions). Then under Production > Compliance select Start Questionnaire and complete it.",
      "When Intuit approves the questionnaire, choose Production, turn on Show credentials and copy the Client ID and Client secret (Development keys only work with sandbox companies).",
      "On this card select Edit: paste the Client ID and Client secret, set Keys for to production or sandbox to match, and Save.",
      "Select Connect to QuickBooks Online, sign in, choose the company and connect. Then select Test.",
    ],
    note: "The Show credentials switch for Production appears only after the App Assessment Questionnaire is approved. The scope com.intuit.quickbooks.accounting is still the one Intuit's OAuth guide uses.",
    sources: [
      { title: "Create and start developing your app", url: "https://developer.intuit.com/app/developer/qbo/docs/get-started/start-developing-your-app", checked: CHECKED },
      { title: "Get the Client ID and Client Secret for your app", url: "https://developer.intuit.com/app/developer/qbo/docs/get-started/get-client-id-and-client-secret", checked: CHECKED },
      { title: "Set up OAuth 2.0", url: "https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0", checked: CHECKED },
      { title: "Publish your app", url: "https://developer.intuit.com/app/developer/qbo/docs/go-live/publish-app", checked: CHECKED },
    ],
  },
  freight: {
    title: "Australia Post and StarTrack freight",
    steps: [
      "Australia Post (free): open the PAC and Postcode Search API registration page, enter your first name, last name, email, business name and website, agree to the Developer Centre terms and select Submit. The API key is emailed to you.",
      "StarTrack (contract customers only): log in to the Australia Post Developer Centre with your business MyPost account and register for a Shipping and Tracking API key. Have your StarTrack account number ready; the person asking must be the account holder's official representative.",
      "For in-house use Australia Post first sends test bed credentials (about a day). When ready to go live, ask for production through their support form; they validate and email an invitation (about 5 business days).",
      "Accept the invitation, log in, open the Projects tab and select Create API Key: name the project and key (letters and numbers only) and create a secret, which is the API password. Under Services, check the pricing service is switched on.",
      "On the Freight settings page: paste the Australia Post API key and tick Offer Australia Post at checkout; for StarTrack enter the API key, API password and the 8-digit account number (no leading zeros) and tick Offer StarTrack at checkout.",
      "Select Save freight settings, then use Try a quote and Get prices to check.",
    ],
    note: "The Shipping and Tracking API (which covers StarTrack) is only for Australia Post eParcel and StarTrack contract customers. Test orders must never be created in production.",
    sources: [
      { title: "Postage Assessment Calculation API: Getting started", url: "https://developers.auspost.com.au/apis/pac/getting-started", checked: CHECKED },
      { title: "API access to PAC and Postcode Search API", url: "https://developers.auspost.com.au/apis/pacpcs-registration", checked: CHECKED },
      { title: "Shipping and Tracking API: Getting started", url: "https://developers.auspost.com.au/apis/shipping-and-tracking/getting-started", checked: CHECKED },
      { title: "Register for a Shipping & Tracking API key", url: "https://developers.auspost.com.au/apis/st-registration", checked: CHECKED },
      { title: "Creating a production API key", url: "https://developers.auspost.com.au/apis/shipping-and-tracking/info/integration/creating-key", checked: CHECKED },
    ],
  },
  abn_lookup: {
    title: "ABN Lookup (free)",
    steps: [
      "On ABN Lookup open Tools & resources > Web services and read the Limitations and the web services user guide.",
      "Accept the web services agreement, then complete the registration form.",
      "The Australian Business Register processes it and emails you an authentication GUID.",
      "On this card select Edit, paste the GUID, Save, then Test.",
    ],
    note: "Free of charge. On 12 Dec 2026 the agreement page said new web service registrations are temporarily suspended and to check back in a few days (the bulk ABN dataset is still on data.gov.au).",
    sources: [
      { title: "Web services | ABN Lookup", url: "https://abr.business.gov.au/Tools/WebServices", checked: CHECKED },
      { title: "Web services registration | ABN Lookup", url: "https://abr.business.gov.au/Documentation/WebServiceRegistration", checked: CHECKED },
      { title: "Web Services Agreement | ABN Lookup", url: "https://abr.business.gov.au/Tools/WebServicesAgreement", checked: CHECKED },
    ],
  },
  amazon_sp: {
    title: "Amazon (Selling Partner API)",
    steps: [
      "Sign in to Seller Central (sellercentral.amazon.com.au) as the account's Primary User. Open the menu, select Apps and Services, then Develop Apps.",
      "Complete the developer registration form: Contact Information; Data Access, choosing Private Developer: I build application(s) that integrate my own company with Amazon Services APIs; Roles (Product Listing for catalogue data and Selling Partner Insights for the store list); Use Cases; Security Controls. Tick the agreements and choose Register.",
      "Amazon reviews it and emails case updates to the admin address. Answer any questions within five days or the case closes.",
      "Once approved, on Develop Apps select Add new app client and complete the form. Then choose Edit app and, under LWA credentials, choose View to copy the client identifier and client secret.",
      "Still on Develop Apps, select Authorize app next to your app. Copy the refresh token it shows.",
      "On this card select Edit: paste the LWA client ID and secret and the refresh token, region fe (Far East, which includes Australia) and marketplace A39IBJ37TRP1C6. Save, then Test.",
    ],
    note: "Only the Primary User of the Seller Central account can self-authorise. Each Authorize app press makes a new refresh token; older ones stay valid, so keep only the one you saved.",
    sources: [
      { title: "Register as a Private SP-API Developer", url: "https://developer-docs.amazon.com/sp-api/docs/register-as-a-private-developer", checked: CHECKED },
      { title: "Register your Application", url: "https://developer-docs.amazon.com/sp-api/docs/registering-your-application", checked: CHECKED },
      { title: "View your Application Information and Credentials", url: "https://developer-docs.amazon.com/sp-api/docs/viewing-your-application-information-and-credentials", checked: CHECKED },
      { title: "Authorize Private Applications", url: "https://developer-docs.amazon.com/sp-api/docs/self-authorization", checked: CHECKED },
      { title: "Selling Partner API Roles", url: "https://developer-docs.amazon.com/sp-api/docs/roles-in-the-selling-partner-api", checked: CHECKED },
      { title: "Store Identifiers", url: "https://developer-docs.amazon.com/sp-api/docs/marketplace-ids", checked: CHECKED },
    ],
  },
  search_console: {
    title: "Google Search Console",
    steps: [
      "In the Google Cloud console, pick or create a project, open the API Library, find Google Search Console API and select Enable.",
      "Go to Menu > IAM & Admin > Service Accounts, select Create service account, give it a name and select Done (no project roles are needed). Note its email address.",
      "Select the service account's email, open the Keys tab, choose Add key > Create new key, pick JSON and select Create. The file downloads once only, so keep it safe.",
      "In Search Console, open the property (for example sc-domain:teracomsolutions.com.au), go to Settings > Users and permissions and select Add user.",
      "Enter the service account email (the client_email in the JSON file), choose Restricted (enough for reading Performance data; choose Full only if the site must submit sitemaps), and save.",
      "On this card select Edit, paste the whole JSON key file and the property exactly as Search Console shows it (sc-domain:teracomsolutions.com.au or https://www.teracomsolutions.com.au/), Save, then Test.",
    ],
    note: "You must be an owner of the property to add users. The webmasters.readonly scope covers reading reports; only the read/write webmasters scope (and a Full user) can submit sitemaps.",
    sources: [
      { title: "Authorize requests (Search Console API)", url: "https://developers.google.com/webmaster-tools/v1/how-tos/authorizing", checked: CHECKED },
      { title: "Create access credentials (Google Workspace)", url: "https://developers.google.com/workspace/guides/create-credentials", checked: CHECKED },
      { title: "Managing owners, users, and permissions (Search Console Help)", url: "https://support.google.com/webmasters/answer/7687615", checked: CHECKED },
      { title: "Indexing API prerequisites (service account added in Search Console)", url: "https://developers.google.com/search/apis/indexing-api/v3/prereqs", checked: CHECKED },
    ],
  },
  meta: {
    title: "Meta Pixel and Conversions API",
    steps: [
      "You need Meta Business Suite and the Meta Pixel on the website. Use the same Pixel ID for the website and for these server events.",
      "In Meta Events Manager, choose the Pixel and copy its ID into Pixel ID on this card.",
      "Open the Settings tab. In the Conversions API section, under Set up manually, select Generate access token and follow the pop-up. Meta only shows that link to people with developer rights on the business.",
      "No App Review or extra permissions are needed for this token.",
      "On this card select Edit, paste the token into Conversions API token, Save, then Test. Test event code is optional and only for checking events in Events Manager while testing.",
    ],
    sources: [
      { title: "Get started with the Conversions API", url: "https://developers.facebook.com/documentation/ads-commerce/conversions-api/get-started", checked: CHECKED },
    ],
  },
  ad_google_ads: {
    title: "Google Ads (Shopping)",
    steps: [
      "In the Google Cloud console, pick or create a project, open the API Library, select Google Ads API and select Enable.",
      "Open the Google Ads API Overview page for that project. If the access level is Test, expand Upgrade access level and select Apply for access to get Explorer access (usually approved automatically). Test access cannot touch your real ads account.",
      "Developer tokens are no longer needed: Google sunset them on 9 September 2026 and access now comes from the Cloud project. Leave any developer token box blank.",
      "In the same project, go to the Clients page, select Create Client, choose Web application, add https://www.teracomsolutions.com.au/api/admin/connections/ad_google_ads/callback under Authorised redirect URIs and select Create. Copy the client ID and secret.",
      "On this card select Edit: the 10-digit customer ID without dashes (manager account ID only if you sign in through a manager account), the OAuth client ID and secret. Save.",
      "Select Connect to Google Ads and sign in with a Google login that can use the Google Ads account (Google now asks for a passkey before it issues a refresh token).",
    ],
    note: "Explorer access allows 2,880 operations a day on real accounts and blocks account creation, user management and billing. Basic access needs brand verification of the Cloud project first.",
    sources: [
      { title: "Google Ads API: Introduction (get started)", url: "https://developers.google.com/google-ads/api/docs/get-started/introduction", checked: CHECKED },
      { title: "A new onboarding experience for Google Ads API developers", url: "https://developers.google.com/ads/blog/posts/2026/09/new-onboarding-experience-for-google-ads-api", checked: CHECKED },
      { title: "Access levels and permissible use", url: "https://developers.google.com/google-ads/api/docs/api-policy/access-levels", checked: CHECKED },
      { title: "Developer token", url: "https://developers.google.com/google-ads/api/docs/api-policy/developer-token", checked: CHECKED },
      { title: "Using OAuth 2.0 for Web Server Applications", url: "https://developers.google.com/identity/protocols/oauth2/web-server", checked: CHECKED },
      { title: "Multi-user authentication workflow", url: "https://developers.google.com/google-ads/api/docs/oauth/multi-user-authentication", checked: CHECKED },
    ],
  },
  ad_meta: {
    title: "Meta ads (Facebook and Instagram)",
    steps: [
      "You need a Meta developer app (Business type, with the Marketing API product added) that belongs to the same business portfolio as the ad account.",
      "In Meta Business Suite go to Settings > Users > System users, select Add, choose the Employee role (Admin is not needed) and give it a name such as Teracom website.",
      "Give the system user access: under Apps > Assign users add it to your app; under Accounts > Ad accounts select the ad account and add the system user with permission to manage it; then use Assign assets to add your Facebook Page.",
      "Select the system user, select Generate token, choose your app, tick ads_management and ads_read only (add pages_manage_ads or pages_read_engagement only if the site posts Page ads), then Generate token. Copy it straight away.",
      "On this card select Edit: the ad account ID (digits, without act_), the Page ID and the token. Save, then Test.",
    ],
    note: "Meta's default Marketing API tier is now called Limited access (formerly Standard) and is heavily rate-limited; Full access (formerly Advanced) needs App Review plus at least 500 Marketing API calls in 15 days with under 15% errors. Managing only your own ad account needs no advanced permissions.",
    sources: [
      { title: "Authorization (Marketing API)", url: "https://developers.facebook.com/docs/marketing-api/get-started/authorization", checked: CHECKED },
      { title: "Get started with Ads CLI (system user setup)", url: "https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-cli/setup/get-started", checked: CHECKED },
      { title: "Install Apps and Generate Tokens (system users)", url: "https://developers.facebook.com/docs/marketing-api/system-users/install-apps-and-generate-tokens", checked: CHECKED },
    ],
  },
  ad_ebay: {
    title: "eBay (listings and Promoted Listings)",
    steps: [
      "Join the eBay Developers Program and create a Production keyset. On the Application Keys page copy the App ID (Client ID) and Cert ID (Client Secret).",
      "Select the User Tokens link next to that Client ID. Under Get a Token from eBay via Your Application, add a RuName if there is none (one per keyset is enough).",
      "Fill in the RuName's Display Title, Privacy Policy URL, Auth Accepted URL https://www.teracomsolutions.com.au/api/admin/connections/ad_ebay/callback and Auth Declined URL (HTTPS required), choose the OAuth option and Save. Copy the RuName.",
      "On this card select Edit: App ID, Cert ID, the RuName, your postage, payment and returns policy IDs and the inventory location key. Save.",
      "Select Connect to eBay and sign in with the eBay seller account (not your developer account). The site asks only for sell.inventory, sell.marketing and sell.account.readonly.",
    ],
    note: "Keyset, RuName and seller login must all be Production. eBay's refresh token lasts about 18 months; then press Connect again.",
    sources: [
      { title: "Knowledge Base: Quick OAuth guide (KB 5075)", url: "https://developer.ebay.com/support/knowledge-base/5075", checked: CHECKED },
      { title: "Knowledge Base: getting a user token with a RuName (KB 1198)", url: "https://developer.ebay.com/support/kb-article?KBid=1198", checked: CHECKED },
    ],
  },
  ad_linkedin: {
    title: "LinkedIn Ads",
    steps: [
      "You need a LinkedIn Page for the business. In the LinkedIn Developer Portal create an app linked to that Page.",
      "On the app's Products tab, apply for Advertising API and complete the access form. Approval puts the app in the Development tier (edits up to 5 ad accounts).",
      "Once approved, on the Products tab select View Ad Accounts, then Add Ad Account and enter the nine-digit Account ID from Campaign Manager.",
      "On the Auth tab, add https://www.teracomsolutions.com.au/api/admin/connections/ad_linkedin/callback as an authorised redirect URL and check r_ads, rw_ads and r_ads_reporting are listed. Copy the Client ID and Client Secret.",
      "On this card select Edit: Client ID, Client Secret and the ad account ID. Save.",
      "Select Connect to LinkedIn and sign in with a member who has a Campaign Manager role on the ad account (Account manager or Campaign manager for edits).",
    ],
    note: "LinkedIn access tokens last 60 days. Programmatic refresh tokens are only for a limited set of partners; without one, press Connect again before the 60 days are up.",
    sources: [
      { title: "Quick Start (LinkedIn Marketing)", url: "https://learn.microsoft.com/en-us/linkedin/marketing/quick-start", checked: CHECKED },
      { title: "Increasing Access", url: "https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access", checked: CHECKED },
      { title: "LinkedIn 3-Legged OAuth Flow", url: "https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow", checked: CHECKED },
      { title: "Key Concepts (Ad Account roles)", url: "https://learn.microsoft.com/en-us/linkedin/marketing/getting-started", checked: CHECKED },
    ],
  },
  ad_pinterest: {
    title: "Pinterest Ads",
    steps: [
      "Sign in with a Pinterest business account, verify its email address, go to My apps and accept the Developer Terms of Service.",
      "Select Connect app, fill in the request form and submit it for Trial access. Pinterest reviews it and emails you.",
      "Once approved, in My apps select Manage, open the Configure tab and under Redirect URIs enter https://www.teracomsolutions.com.au/api/admin/connections/ad_pinterest/callback, then Add. Copy the App ID and App secret.",
      "On this card select Edit: the App ID and App secret, the ad account ID and board ID. Save.",
      "Select Connect to Pinterest and allow access (the site asks for ads:read, ads:write, boards:read, pins:read and pins:write).",
    ],
    note: "Pinterest access tokens last 30 days; the refresh token lasts 60 days and renews each time it is used, so it keeps working as long as the site refreshes at least every 60 days.",
    sources: [
      { title: "Connect app", url: "https://developers.pinterest.com/docs/getting-started/connect-app/", checked: CHECKED },
      { title: "Set up authentication and authorization", url: "https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/", checked: CHECKED },
    ],
  },
  ad_tiktok: {
    title: "TikTok Ads",
    steps: [
      "Sign in to the TikTok For Business Developers portal, register as a developer and select Create an App.",
      "Enter the app name and App description, set the Advertiser redirect URL to https://www.teracomsolutions.com.au/api/admin/connections/ad_tiktok/callback, and under Scope of permission tick only what the site needs (ad account, campaign and reporting management). Submit.",
      "Check My Apps > Verification Status. If rejected, edit and resubmit.",
      "When approved, open My Apps > App Detail > Basic Information and copy the App ID and Secret into this card with Edit. Save.",
      "Select Connect to TikTok and tick the ad account (advertiser) to allow. If Advertiser ID is blank, the first one allowed is filled in.",
    ],
    note: "TikTok's long-term advertiser access token does not expire, but stops working if the advertiser cancels the authorisation.",
    sources: [
      { title: "Create a developer app", url: "https://business-api.tiktok.com/portal/docs/create-a-developer-app/v1.3", checked: CHECKED },
      { title: "Obtain a long-term access token", url: "https://business-api.tiktok.com/portal/docs/obtain-a-long-term-access-token/v1.3", checked: CHECKED },
    ],
  },
  ad_snapchat: {
    title: "Snapchat Ads",
    steps: [
      "You must be an Organization Admin in Snap Business Manager.",
      "In Business Manager open Business Details and create an OAuth app (+OAuth App), agreeing to the Snap Developer Terms and Snap Business Tools Terms.",
      "Give it a name and add https://www.teracomsolutions.com.au/api/admin/connections/ad_snapchat/callback as the redirect URI. Copy the Client ID and Client Secret at once: the secret is shown only once.",
      "On this card select Edit: the client ID and secret and the ad account ID. Save.",
      "Select Connect to Snapchat and sign in (the site asks only for snapchat-marketing-api).",
    ],
    note: "Snap access tokens last 60 minutes; the site renews them with the long-lived refresh token.",
    sources: [
      { title: "Authentication (Ads API)", url: "https://developers.snap.com/marketing-api/Ads-API/authentication", checked: CHECKED },
      { title: "Quick Start (Ads API)", url: "https://developers.snap.com/marketing-api/Ads-API/quick-start", checked: CHECKED },
    ],
  },
  ad_reddit: {
    title: "Reddit Ads",
    steps: [
      "Sign in to Reddit Ads as a business admin with a verified account.",
      "Go to Business > Developer Portal, select Add Apps > Create an app, agreeing to the Advertising Services Agreement, Developer Terms and User Agreement.",
      "Fill in the name, About URL and redirect URL https://www.teracomsolutions.com.au/api/admin/connections/ad_reddit/callback, then select Create App. Copy the app ID and secret.",
      "On this card select Edit: the app ID and secret and the ad account ID. Save.",
      "Select Connect to Reddit and allow access. The site asks for adsread and adsedit with permanent duration, so it keeps working.",
    ],
    note: "Advertisers do not need allowlisting or approval from Reddit to use the Ads API for their own account.",
    sources: [
      { title: "Create a Reddit Application", url: "https://business.reddithelp.com/s/article/Create-a-Reddit-Application", checked: CHECKED },
      { title: "Authenticate Your Developer Application", url: "https://business.reddithelp.com/s/article/authenticate-your-developer-application", checked: CHECKED },
    ],
  },
  mp_cj: {
    title: "CJ Dropshipping",
    steps: [
      "Sign in to CJ Dropshipping. In the left menu open Apps, then Install App. Under Others, install API (skip this if it already shows a green tick).",
      "Open the Get API Key page (cjdropshipping.com/my.html#/authorize/API). On the API tab, select Add API.",
      "Enter an API Key Name (for example Teracom), set Type to API Key and select Confirm.",
      "In the row whose Type is API Key, use the copy icon in the API Key & MCP Token column to copy the key. It starts with your CJ user number and @api@.",
      "On this card select Edit and paste the key. Leave Test mode on until you're ready. Select Save, then Test.",
    ],
    note: "The site swaps the key for an access token itself. The token and its refresh token last 180 days, and CJ allows one token call a second.",
    sources: [
      { title: "How to Get API Key", url: "https://developers.cjdropshipping.com/en/api/start/apikey.html", checked: CHECKED },
      { title: "1 Authentication", url: "https://developers.cjdropshipping.com/en/api/api2/api/auth.html", checked: CHECKED },
    ],
  },
  mp_aliexpress: {
    title: "AliExpress",
    steps: [
      "Sign in to the AliExpress Open Platform (openservice.aliexpress.com) and apply to become a developer for the dropshipping APIs.",
      "Create the app, and set its callback URL to https://www.teracomsolutions.com.au/api/admin/marketplace/aliexpress/callback. AliExpress sends the sign-in code there.",
      "Copy the App Key and App Secret that AliExpress gives the app.",
      "On this card select Edit, paste both and select Save. Then open Marketplace and select Connect AliExpress, signing in with the AliExpress account that will place the orders.",
    ],
    note: "The Open Platform's guides only load after you sign in, so the exact screen and menu names couldn't be checked against AliExpress's own pages. The steps above use only the official API reference's wording.",
    sources: [
      { title: "Getting Started - AliExpress Open Platform", url: "https://openservice.aliexpress.com/doc/doc.htm", checked: CHECKED },
      { title: "API Reference - AliExpress Open Platform", url: "https://openservice.aliexpress.com/doc/api.htm", checked: CHECKED },
    ],
  },
  network_folder: {
    title: "Network folder on the Synology",
    steps: [
      "Sign in to DSM in a browser at the NAS's IP address followed by :5000.",
      "Go to Control Panel > Shared Folder and click Create > Create Shared Folder. Give it a name (for example Signed forms) and pick its Location.",
      "Go to Control Panel > User & Group > User and click Create. Give the user a name and a strong password (or Generate Random Password). On Join groups, add it only to users. On Assign shared folders permissions, give Read/Write to that one shared folder and No access to the rest. Click Apply.",
      "Under Control Panel > File Services > SMB, make sure SMB is turned on.",
      "On this card select Edit. Server is the NAS's address, Shared folder is the shared folder's name, the folder inside it is optional, then the user's name and password. Select Save, then Test.",
    ],
    sources: [
      { title: "Create a Shared Folder", url: "https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_share_create?version=7", checked: CHECKED },
      { title: "Create a User", url: "https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_user_create?version=7", checked: CHECKED },
      { title: "SMB Service", url: "https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_winmacnfs_desc?version=7", checked: CHECKED },
    ],
  },
  backup_nas: {
    title: "Backup NAS on the Synology",
    steps: [
      "Sign in to DSM in a browser at the NAS's IP address followed by :5000.",
      "Go to Control Panel > Shared Folder and click Create > Create Shared Folder. Name it (for example Website backups); about 12 GB holds the 8 backups kept. Turning on Enable Recycle Bin is a good idea.",
      "Go to Control Panel > User & Group > User and click Create. Give the user a name and a strong password. On Join groups, add it only to users. On Assign shared folders permissions, give Read/Write to that one shared folder and No access to the rest. Click Apply.",
      "Under Control Panel > File Services > SMB, make sure SMB is turned on.",
      "On this card select Edit: Server 10.0.0.10, Share is the shared folder's name, then the user's name and password and a passphrase. Keep the passphrase in Zoho Vault, because a backup can't be opened without it. Select Save, then Test.",
      "Open Backups (the button on this card) and press Back up now.",
    ],
    sources: [
      { title: "Create a Shared Folder", url: "https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_share_create?version=7", checked: CHECKED },
      { title: "Create a User", url: "https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_user_create?version=7", checked: CHECKED },
      { title: "SMB Service", url: "https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_winmacnfs_desc?version=7", checked: CHECKED },
    ],
  },
  web_search: {
    title: "Web search",
    steps: [
      "searxng (the default) is our own search service: free, and no key needed. Leave it unless you want another engine.",
      "serper (Google results): sign up at serper.dev and copy your API key. You get 2,500 free searches with no card. After that, top-ups start at US$50 for 50,000 credits, and credits last 6 months.",
      "tavily (built for AI): sign up at app.tavily.com and copy the API key (it starts with tvly-). You get 1,000 credits a month with no card.",
      "brave: register at api-dashboard.search.brave.com. Under Plans, choose a plan and add a credit card (each plan includes US$5 of free credit a month). Then go to API Keys, select Add API Key, name it and copy the key.",
      "On this card select Edit, choose the engine, paste its key, select Save, then Test. If a paid engine fails, searches fall back to SearXNG.",
    ],
    note: "SearXNG only answers the site when json is listed under search: formats: in its settings.yml. Serper's public page doesn't name the dashboard screen that shows the key.",
    sources: [
      { title: "search: (SearXNG settings)", url: "https://docs.searxng.org/admin/settings/settings_search.html", checked: CHECKED },
      { title: "Serper - The World's Fastest and Cheapest Google Search API", url: "https://serper.dev/", checked: CHECKED },
      { title: "Tavily Quickstart", url: "https://docs.tavily.com/documentation/quickstart", checked: CHECKED },
      { title: "Brave Search API Quickstart", url: "https://api-dashboard.search.brave.com/documentation/quickstart", checked: CHECKED },
      { title: "Brave Search API", url: "https://brave.com/search/api/", checked: CHECKED },
    ],
  },
  linkedin: {
    title: "LinkedIn company page posting",
    steps: [
      "Sign in at linkedin.com/developers/apps and create a new app linked to the Teracom company page. Use a new app with no other products on it, and don't put 'Linked' or 'In' in the app name.",
      "Ask a super admin of the company page to verify the app for the page. LinkedIn checks this before it approves access.",
      "On the app's Products tab, request Development tier access to the Community Management API. Have ready a business email (it gets verified), the company's legal name, registered address, website and privacy policy. Wait for LinkedIn to approve it.",
      "Open the Token Generator (linkedin.com/developers/tools/oauth/token-generator). Select the app, choose the OAuth flow and tick only w_organization_social and r_organization_social. Approve it while signed in as a page Administrator or Content admin, then select Copy token.",
      "Get the page ID: open the company page as an admin. The number in the address (linkedin.com/company/12345678/admin) is the ID.",
      "On this card select Edit. Paste the token into Access token and urn:li:organization:<number> into Author URN. Select Save, then Check.",
      "The token lasts 60 days. Before it runs out, repeat step 4 and paste the new token.",
    ],
    note: "LinkedIn only gives refresh tokens to a small set of partners, so plan to make a new token every 60 days. Development tier allows 500 calls per app a day, which is plenty for company posts. The Standard tier needs a screen recording, so skip it unless the limit is ever reached.",
    sources: [
      { title: "Community Management - Overview", url: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview", checked: CHECKED },
      { title: "Community Management App Review", url: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review", checked: CHECKED },
      { title: "Developer Portal Tools", url: "https://learn.microsoft.com/en-us/linkedin/shared/authentication/developer-portal-tools", checked: CHECKED },
      { title: "Posts API", url: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api", checked: CHECKED },
      { title: "LinkedIn 3-Legged OAuth Flow", url: "https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow", checked: CHECKED },
    ],
  },
  facebook: {
    title: "Facebook Page posting",
    steps: [
      "Go to developers.facebook.com/apps/creation and create an app: enter the app name and contact email, choose the use case Manage everything on your Page, pick the business portfolio, then Go to dashboard.",
      "Open the Graph API Explorer (developers.facebook.com/tools/explorer). In Meta App choose the app. In User or Page, get a User access token.",
      "Under Permissions add only pages_show_list, pages_read_engagement, pages_manage_posts, pages_manage_engagement and pages_read_user_engagement. Generate the token and choose the Teracom Page. Your account needs full control of the Page.",
      "In the query box enter me/accounts and select Submit. Under the Teracom Page, copy its id (the Page ID).",
      "In the app's dashboard under App settings > Basic, copy the App ID and the App secret.",
      "On this card select Edit. Paste the Explorer's Access Token into Page access token, then the Page ID, App ID and App secret. Select Save, then Check. On Save the console swaps the token for a long-lived Page token, which has no fixed expiry.",
      "Switch the app to Live with the app mode toggle in the App Dashboard toolbar. Posts made while the app is in Development mode are only seen by people with a role on the app.",
    ],
    note: "In Live mode, only permissions Meta has approved through App Review work. If Check works but posts fail after you go Live, look at the app's App Review page.",
    sources: [
      { title: "Create an App with Meta", url: "https://developers.facebook.com/docs/development/create-an-app", checked: CHECKED },
      { title: "Posts (Pages API)", url: "https://developers.facebook.com/docs/pages-api/posts", checked: CHECKED },
      { title: "Graph Explorer Guide", url: "https://developers.facebook.com/docs/graph-api/guides/explorer", checked: CHECKED },
      { title: "Long-lived access tokens - Facebook Login", url: "https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived", checked: CHECKED },
      { title: "App Modes", url: "https://developers.facebook.com/docs/development/build-and-test/app-modes", checked: CHECKED },
    ],
  },
  instagram: {
    title: "Instagram posting (through the Facebook Page)",
    steps: [
      "The Instagram account must be a professional (business) account linked to the Teracom Facebook Page. To link them on Facebook: switch into the Page, click the Page's profile picture, then Settings and privacy > Settings > Linked accounts (under Permissions) > Instagram > Connect account.",
      "Set up the Facebook card first. In the Graph API Explorer, also add instagram_basic and instagram_content_publish (pages_show_list and pages_read_engagement are already there). If you have a business portfolio role on the Page, also add ads_management and ads_read. Generate the token and choose the Instagram account when asked.",
      "In the Explorer, run me/accounts and copy the Page's id. Then run <PAGE-ID>?fields=instagram_business_account and copy the id inside instagram_business_account.",
      "On this card select Edit. Paste the token into Access token and that id into Instagram business account ID. Select Save, then Check.",
    ],
    note: "Instagram fetches each picture or video from a public web address when it publishes. The console handles that. If the Page needs Page Publishing Authorisation, finish that before posting.",
    sources: [
      { title: "Content Publishing", url: "https://developers.facebook.com/docs/instagram-platform/content-publishing", checked: CHECKED },
      { title: "Get started with Instagram API with Facebook Login", url: "https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/get-started", checked: CHECKED },
      { title: "How to connect or disconnect Instagram and your Facebook Page", url: "https://www.facebook.com/help/1148909221857370", checked: CHECKED },
    ],
  },
  x: {
    title: "X posting",
    steps: [
      "Sign in to the Developer Console at console.x.com with the Teracom X account. Buy credits and set a spending limit for each billing cycle. Posting costs US$0.015 a post, or US$0.20 if the post has a link.",
      "Create the app (or open the existing one). Under User authentication settings choose the app type Web App (confidential client).",
      "Set the Callback URI to the address this card shows under Posting credentials (https://www.teracomsolutions.com.au/api/admin/social/x/callback on the live site). It must match exactly.",
      "Allow the scopes tweet.read, tweet.write, users.read, offline.access and media. offline.access gives the site a refresh token, so it stays signed in.",
      "In Keys and tokens, copy the OAuth 2.0 Client ID and Client Secret. X shows the secret only once.",
      "On this card paste them into OAuth 2.0 Client ID and OAuth 2.0 Client secret and select Save. Then select Connect to X, sign in as the Teracom X account and authorise the app. Back here, select Check.",
      "Older set-ups: the four OAuth 1.0a keys (API key, API key secret, Access token, Access token secret) still work until 31 March 2027. Once Connect to X has worked, leave them blank.",
    ],
    note: "X has no free plan. It's pay per use from prepaid credits, and requests stop when the spending limit is reached. X says OAuth 1.0a is turned off for new apps and will be retired on 31 March 2027.",
    sources: [
      { title: "Apps", url: "https://docs.x.com/fundamentals/developer-apps", checked: CHECKED },
      { title: "X API pay-per-usage pricing and credits", url: "https://docs.x.com/x-api/getting-started/pricing", checked: CHECKED },
      { title: "OAuth 2.0 Authorization Code Flow with PKCE", url: "https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code", checked: CHECKED },
    ],
  },
  snapchat: {
    title: "Snapchat Public Profile (Stories)",
    steps: [
      "Use a shared Teracom Snapchat login with a Public Profile, and a Snap business account made in Ads Manager (ads.snapchat.com).",
      "In Ads Manager select Business Dashboard, then Business Details, and create the OAuth app there. Don't use the Snap developer portal: Snap says those Client IDs don't work with the Public Profile API.",
      "Set the app's redirect URI to https://www.teracomsolutions.com.au/api/admin/social/snapchat/callback. Copy the Client ID and Client secret.",
      "Email your Snap contact the Client ID (never the secret) and say what it's for: posting Teracom's Stories. Snap must add it to the allowlist for the Public Profile API before Connect will work.",
      "On this card select Edit, paste the Client ID and Client secret, and select Save. Then select Connect Snapchat, sign in as the business and select Continue. Back here, select Check.",
    ],
    note: "Access tokens last one hour. The site keeps the refresh token and renews them itself. A 403 AUTHORIZATION_PERMISSION_DENIED usually means Snap hasn't allowlisted the Client ID yet.",
    sources: [
      { title: "Get Started (Public Profile API)", url: "https://developers.snap.com/api/marketing-api/Public-Profile-API/GetStarted", checked: CHECKED },
    ],
  },
  youtube: {
    title: "YouTube footer link",
    steps: [
      "Sign in to YouTube Studio (studio.youtube.com) with the Teracom channel.",
      "In the left menu select Customisation, then Basic info. Under Handle, copy the handle URL (youtube.com/@yourhandle).",
      "On this card select Edit, paste it into Profile link, tick Show this link in the website footer, and select Save.",
    ],
    note: "Nothing is posted to YouTube. This card only sets the footer icon. youtube.com/handle lists every address for the channel.",
    sources: [
      { title: "Understand your YouTube channel's URLs", url: "https://support.google.com/youtube/answer/6180214", checked: CHECKED },
      { title: "Find your YouTube user & channel IDs", url: "https://support.google.com/youtube/answer/3250431", checked: CHECKED },
    ],
  },
};

// Suppliers whose connector is not built: the card says so instead of giving steps.
export const UNBUILT_SUPPLIERS = ['mp_banggood', 'mp_bigbuy', 'mp_spocket', 'mp_zendrop', 'mp_dsers', 'mp_syncee', 'mp_dropshipzone',
  'mp_ingram_micro', 'mp_doba', 'mp_inventory_source'];
export const NOT_BUILT = 'The connector for this supplier is not built yet: saving a key here does nothing. Until it is, import its product list as a spreadsheet on the Marketplace page.';

export function instructionsFor(key) {
  return INSTRUCTIONS[key] || null;
}

export function isOfficialUrl(url) {
  let host;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    host = parsed.hostname.toLowerCase();
  } catch {
    return false;
  }
  return OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** 2026-12-13 -> 13 December 2026 */
export function checkedLabel(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
