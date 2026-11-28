'use client';

import AdminHelpIcon from '@/components/AdminHelpIcon';

// The Help button on each Connections card that is not a server, hosting or accounting card (Robert, 29 November
// 2026: "make sure the instructions are in there of what you've researched from the internet ... so we know they're
// accurate"). Every step comes from the provider's own page listed under "Checked against", read on 29 November
// 2026. Where a provider needs a sign-in step the console cannot do yet, the help says so instead of guessing.
const CHECKED = '29 November 2026';
const NEEDS_CONNECT = 'The last step needs the website to send you to the platform to sign in and come back with a refresh token (a Connect button, like Zoho Books has). That button is not built for this platform yet, so this card cannot be finished by hand. Ask for the Connect button to be built before starting.';
const NOT_BUILT = 'The connector for this supplier is not built yet: saving a key here does nothing. Until it is, import its product list as a spreadsheet on the Marketplace page.';

const HELP = {
  meta: {
    title: 'Meta Pixel and Conversions API',
    steps: [
      'You need a Meta Business Suite and the Meta Pixel for the website. Use the same Pixel ID for the website and for these server events.',
      'In Meta Events Manager, choose the Pixel and copy its ID into Pixel ID on this card.',
      'Still in Events Manager, open the Settings tab. In the Conversions API section, under Set up manually, select Generate access token and follow the pop-up. (Meta only shows that link to people with developer rights on the business.)',
      'Paste the token into Conversions API token on this card and Save. Test event code is optional: it is only for checking events in Events Manager while testing.',
    ],
    sources: [['Meta: Get started with the Conversions API', 'https://developers.facebook.com/docs/marketing-api/conversions-api/get-started']],
  },
  network_folder: {
    title: 'Network folder on the Synology',
    steps: [
      'Sign in to the Synology (DSM) in a browser at its address followed by :5000.',
      'Control Panel > Shared Folder > Create > Create Shared Folder, and name it (for example Signed forms).',
      'Control Panel > User & Group > User > Create. Give it a name and a strong password; on Assign shared folders permissions give it Read/Write to that shared folder only.',
      'Check Control Panel > File Services > SMB is turned on.',
      'On this card select Edit: Server is the NAS\'s address, Shared folder is the shared folder\'s name, the folder inside it is optional, then that user\'s name and password. Save, then Test.',
    ],
    sources: [
      ['Synology: Create a user (DSM 7)', 'https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_user_create?version=7'],
      ['Synology: Create a shared folder', 'https://www.synology.com/fr-fr/knowledgebase/tutorials/571'],
    ],
  },
  backup_nas: {
    title: 'Backup NAS on the Synology',
    steps: [
      'Sign in to the Synology (DSM) in a browser at its address followed by :5000.',
      'Control Panel > Shared Folder > Create > Create Shared Folder, and name it (for example Website backups). Backups need about 12 GB with the 8 kept.',
      'Control Panel > User & Group > User > Create. Give it a name and a strong password; on Assign shared folders permissions give it Read/Write to that shared folder only.',
      'Check Control Panel > File Services > SMB is turned on.',
      'On this card select Edit: Server 10.0.0.10, Share is the shared folder\'s name, then that user\'s name and password, and a passphrase. Keep the passphrase in Zoho Vault: without it a backup cannot be opened. Save, then Test.',
      'Open Backups (the button on this card) and press Back up now.',
    ],
    sources: [
      ['Synology: Create a user (DSM 7)', 'https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/file_user_create?version=7'],
      ['Synology: Create a shared folder', 'https://www.synology.com/fr-fr/knowledgebase/tutorials/571'],
    ],
  },
  voice: {
    title: 'Voice: Azure Speech (natural Australian voice)',
    steps: [
      'You need an Azure subscription (Microsoft offers a free one to start).',
      'In the Azure portal, create a Foundry resource for Speech.',
      'When it has deployed, select Go to resource and open its keys. Copy one key and the region (for example australiaeast).',
      'On this card select Edit: Engine azure, paste the key, enter the region and choose the voice. Save, then Test to hear it.',
    ],
    note: 'Without this, Tera uses each visitor\'s own browser voice, which differs by device. Microsoft advises keeping the key private and rotating it now and then.',
    sources: [['Microsoft: Text to speech quickstart', 'https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-text-to-speech?pivots=programming-language-rest']],
  },
  web_search: {
    title: 'Web search',
    steps: [
      'searxng (the default) is our own search service on this server: free, no key. Leave it unless you want another engine.',
      'serper (Google results): sign up at serper.dev (2,500 free searches, no card), copy the API key from its dashboard.',
      'tavily (built for AI): sign up at tavily.com for a free key (1,000 credits a month, no card). Keys start tvly-.',
      'brave: sign in to the Brave Search API dashboard (api-dashboard.search.brave.com), subscribe to a plan and copy the API key.',
      'On this card select Edit, choose the engine, paste its key, Save, then Test. If a paid engine fails, searches fall back to SearXNG.',
    ],
    sources: [
      ['Serper', 'https://serper.dev/'],
      ['Tavily docs', 'https://docs.tavily.com/'],
      ['Brave Search API: Web search', 'https://api-dashboard.search.brave.com/app/documentation/web-search/get-started'],
    ],
  },
  abn_lookup: {
    title: 'ABN Lookup (free)',
    steps: [
      'Open ABN Lookup > Web services, read the limitations and the user guide, then accept the web services agreement and fill in the registration form.',
      'The Australian Business Register emails you an authentication GUID.',
      'On this card select Edit, paste the GUID, Save, then Test.',
    ],
    note: 'Free of charge. If your contact details change, tell them with your GUID so they can warn you about outages.',
    sources: [['ABN Lookup: Web services', 'https://abr.business.gov.au/Tools/WebServices']],
  },
  mp_cj: {
    title: 'CJ Dropshipping',
    steps: [
      'Sign in to your CJ Dropshipping account.',
      'Go to Authorization > API > API Key and press Generate. Copy the full key with the copy icon next to the eye icon (the list only shows it masked).',
      'On this card select Edit, paste the key, leave Test mode on until you are ready, Save, then Test.',
    ],
    note: 'The website swaps the key for an access token itself. Orders are paid from your CJ balance.',
    sources: [['CJ: Authentication', 'https://developers.cjdropshipping.com/en/api/api2/api/auth.html']],
  },
  mp_aliexpress: {
    title: 'AliExpress',
    steps: [
      'You need an AliExpress Open Platform developer account with a Dropshipping app (openservice.aliexpress.com). Its pages need a login, so the exact screens were not checked.',
      'Copy the app\'s App key and App secret into this card with Edit, and Save.',
      'Open Marketplace (the button on this card) and press Connect AliExpress to sign in with your AliExpress account.',
    ],
    sources: [['AliExpress Open Platform', 'https://openservice.aliexpress.com/']],
  },
  ad_google_ads: {
    title: 'Google Ads (Shopping)',
    steps: [
      'In the Google Cloud console, choose or create a project and enable the Google Ads API.',
      'Open the Google Ads API Overview page for that project. If the access level is Test, expand Upgrade access level and apply for Explorer (Google usually approves it automatically). Test access cannot touch your real account.',
      'Developer tokens are no longer needed: Google retired them on 9 September 2026. Leave that box blank.',
      'In Google Ads, copy the 10-digit customer ID without the dashes into Customer ID. Fill in Manager account ID only if you sign in through a manager account.',
      'Create an OAuth client in the same Cloud project and paste its client ID and secret here.',
      NEEDS_CONNECT,
    ],
    sources: [
      ['Google: Quick start', 'https://developers.google.com/google-ads/api/docs/get-started/make-first-call'],
      ['Google: Developer token sunset', 'https://developers.google.com/google-ads/api/docs/api-policy/developer-token'],
    ],
  },
  ad_meta: {
    title: 'Meta ads (Facebook and Instagram)',
    steps: [
      'You need a Facebook app that belongs to your business portfolio.',
      'In Meta Business Suite go to Settings > Users > System users and select Add new system user. Name it and select Create system user.',
      'Assign it your Facebook Page and ad account.',
      'Select Generate new token, choose your app, tick ads_management and ads_read, and select Generate token. Copy it straight away: Meta shows it only once.',
      'On this card select Edit: the ad account ID (digits, without act_), the Page ID and the token. Save, then Test.',
    ],
    note: 'Meta\'s default Limited access is heavily rate-limited; Full access comes after App Review and 500 successful calls in 15 days.',
    sources: [
      ['Meta: Add system users', 'https://www.facebook.com/business/help/503306463479099'],
      ['Meta: Marketing API authorization', 'https://developers.facebook.com/docs/marketing-api/get-started/authorization'],
    ],
  },
  ad_ebay: {
    title: 'eBay (listings and Promoted Listings)',
    steps: [
      'Join the eBay Developers Program and create Production application keys. Copy the App ID (Client ID) and Cert ID (Client Secret) into this card.',
      'Copy your postage, payment and returns business policy IDs and your inventory location key.',
      NEEDS_CONNECT + ' eBay\'s own guide gets the refresh token by signing in through the app\'s RuName and exchanging the code.',
    ],
    sources: [
      ['eBay: Quick OAuth guide', 'https://developer.ebay.com/support/knowledge-base/5075'],
      ['eBay: Authorization', 'https://developer.ebay.com/develop/guides/sell/authorization'],
    ],
  },
  ad_linkedin: {
    title: 'LinkedIn Ads',
    steps: [
      'You need a LinkedIn developer app with access to the advertising scopes r_ads, rw_ads and r_ads_reporting.',
      'Open the LinkedIn Developer Portal Token Generator, select the app, choose the OAuth flow and those scopes, and approve the request.',
      'Copy the token and paste it into Access token on this card with the ad account ID (digits). Save, then Test.',
    ],
    note: 'A token made this way lasts 60 days; then make a new one. LinkedIn-Version is 202611 (each version is supported for at least a year).',
    sources: [
      ['LinkedIn: Developer Portal tools', 'https://learn.microsoft.com/en-us/linkedin/shared/authentication/developer-portal-tools'],
      ['LinkedIn: Marketing API versioning', 'https://learn.microsoft.com/en-us/linkedin/marketing/versioning'],
    ],
  },
  ad_pinterest: {
    title: 'Pinterest Ads',
    steps: [
      'Sign in with a Pinterest business account, verify its email address, go to My apps and accept the Developer Terms.',
      'Select Connect app, fill in the request form and submit it. Pinterest reviews it and emails you.',
      'Once approved, My apps shows the App ID and App secret: copy them into this card with the ad account ID and board ID.',
      NEEDS_CONNECT + ' (Pinterest\'s test tokens expire after 24 hours, so they are no use here.)',
    ],
    sources: [['Pinterest: Connect app', 'https://developers.pinterest.com/docs/getting-started/connect-app/']],
  },
  ad_tiktok: {
    title: 'TikTok Ads',
    steps: ['You need a TikTok for Business developer app for the Marketing API.', NEEDS_CONNECT],
    sources: [['TikTok API for Business', 'https://business-api.tiktok.com/portal/docs']],
  },
  ad_snapchat: {
    title: 'Snapchat Ads',
    steps: ['You need an OAuth app in Snapchat Business Manager for the Marketing API.', NEEDS_CONNECT],
    sources: [['Snap Marketing API', 'https://developers.snap.com/api/marketing-api/Ads-API/introduction']],
  },
  ad_reddit: {
    title: 'Reddit Ads',
    steps: ['You need a Reddit Ads API app.', NEEDS_CONNECT],
    sources: [['Reddit Ads API', 'https://ads-api.reddit.com/docs/']],
  },
};

const UNBUILT_SUPPLIERS = ['mp_banggood', 'mp_bigbuy', 'mp_spocket', 'mp_zendrop', 'mp_dsers', 'mp_syncee', 'mp_dropshipzone',
  'mp_ingram_micro', 'mp_doba', 'mp_inventory_source'];

export function hasSetupHelp(key) {
  return Boolean(HELP[key]) || UNBUILT_SUPPLIERS.includes(key);
}

export default function ConnectionSetupHelp({ connectionKey, name }) {
  const help = HELP[connectionKey];
  if (!help && !UNBUILT_SUPPLIERS.includes(connectionKey)) return null;
  return (
    <AdminHelpIcon label="Help">
      <h4>{help ? help.title : name}: setting up</h4>
      {help ? (
        <ol>
          {help.steps.map((step, i) => <li key={i}>{step}</li>)}
        </ol>
      ) : <p>{NOT_BUILT}</p>}
      {help?.note ? <p>{help.note}</p> : null}
      {help?.sources?.length ? (
        <>
          <h4>Checked against</h4>
          <ul>
            {help.sources.map(([label, url]) => (
              <li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>
            ))}
          </ul>
          <p className="admin-muted">Read on {CHECKED}. Providers change their screens; if a step no longer matches, tell Tera.</p>
        </>
      ) : null}
      <p className="admin-muted">Secrets are stored encrypted and never shown again; a blank box keeps the saved value.</p>
    </AdminHelpIcon>
  );
}
