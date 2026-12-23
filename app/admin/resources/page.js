import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminResourceSources from '@/components/AdminResourceSources';
import AdminResourceUpload from '@/components/AdminResourceUpload';
import AdminResourcesTabs from '@/components/AdminResourcesTabs';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import { fetchSupplierPricing } from '@/lib/api/adminPricing';
import { fetchResourceSources, resourceBrands } from '@/lib/api/adminResources';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Resources|Teracom Solutions', BRAND),
};

export default async function AdminResourcesPage() {
  const token = await requireAdminToken();

  let sources = [];
  let suppliers = [];
  let brands = [];
  let suppliersRefused = false;
  let loadError = '';

  try {
    [sources, suppliers] = await Promise.all([
      fetchResourceSources(token),
      fetchSupplierPricing(token).catch((err) => {
        if (!isAccessError(err)) throw err;
        suppliersRefused = true;
        return [];
      }),
    ]);
    // Load brands for the upload form
    try {
      brands = await resourceBrands(token);
    } catch {
      brands = [];
    }
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    if (isAccessError(err)) return <AdminNoAccess />;
    loadError = 'Unable to load Resources from the backend.';
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Resources
        <AdminHelpIcon>
          <h4>What this section is for</h4>
          <p>Point it at a supplier&apos;s or manufacturer&apos;s downloads page and it collects the PDFs there -- data sheets, user manuals, installer manuals, brochures -- keeps a copy on our server, and shows them on the matching product page in the store. On the schedule you choose it goes back, notices anything new or changed, and brings it in.</p>
          <h4>Adding a website</h4>
          <ul>
            <li><strong>Page to watch</strong> - the downloads or support page. Tick <em>Also look at pages on the same site</em> when the files sit one click deeper (a product page per model, say); it follows links on the same site, up to the Max pages you set (60 by default; a big document library may need more).</li>
            <li><strong>Collect</strong> - which kinds of document to keep. A file is classified from its link text and name (install → installer manual, datasheet/spec → data sheet, manual/guide → user manual, brochure → brochure).</li>
            <li><strong>Check</strong> - how often to revisit. The scheduler on the server runs every 15 minutes and starts any check that is due; <em>Check now</em> runs one immediately.</li>
          </ul>
          <h4>The table</h4>
          <ul>
            <li><strong>Result</strong> - the last check: how many files were found, how many were new, how many had changed since last time. A check that failed or found nothing says why in plain words, and <em>What the check saw</em> opens the website&apos;s page with every page it read.</li>
            <li><strong>Documents</strong> - click the website name to see them, set the store SKU each belongs to, publish or hide them.</li>
            <li><strong>Pause</strong> keeps the documents but stops the schedule; <strong>Remove</strong> deletes the website and every file collected from it.</li>
            <li><strong>Edit</strong> changes any of these settings for a website that is already watched; the next check uses them.</li>
          </ul>
          <h4>When a site turns the checker away</h4>
          <p>Some manufacturers put their whole site behind bot protection (Cloudflare, Imperva). People in a browser get in; automatic tools such as the checker do not, so the check stops and says so. The address is usually right. For those makers, upload their PDFs with <strong>Upload a document</strong>, or ask them to let TeracomResourceBot in.</p>
          <h4>Getting them onto the website</h4>
          <p>The public Resources pages (User Manuals, Datasheets, Installer Manuals, Brochures, Downloads) show the documents you publish here. On a website&apos;s <strong>Edit</strong> form, set its <strong>Brand</strong>, choose where each kind of document goes, and tick <em>Publish new documents automatically</em> if every new find should go straight onto the site (with a one-off option to publish what is already collected). On the documents page, the <strong>Website</strong> column puts one document in a section, and the toolbar publishes the selected ones or everything shown. A document on the website is served from our copy, with a line saying where the manufacturer&apos;s original lives.</p>
          <h4>Getting them onto the store</h4>
          <p>A document appears in the Downloads section of a product page when it is published and its <strong>Store SKU</strong> matches the product&apos;s part number. The SKU is filled in automatically when the file name contains a SKU that is in the store catalogue; otherwise set it on the documents page.</p>
          <h4>Uploading your own documents</h4>
          <p>Choose a PDF (up to 50 MB), give it a title, the brand and the type, and where it shows on the website; it is kept with the other documents under &quot;Uploaded by Teracom&quot;, where the documents page changes its brand, type, SKU or section later; the same file cannot be uploaded twice.</p>
        </AdminHelpIcon>
      </h1>
      <AdminResourcesTabs />
      <p className="lead">Supplier and manufacturer websites we watch for data sheets and manuals, checked on a schedule, published to the Resources pages and shown on the store.</p>

      {loadError ? <p className="form-error" role="alert">{loadError}</p> : (
        <>
          {suppliersRefused ? <p className="form-error" role="status">You do not have access to Pricing, which holds the supplier list, so no suppliers are listed on the forms below. Saving a website leaves its supplier as it is.</p> : null}
          <AdminResourceUpload brands={brands} />
          <AdminResourceSources sources={sources} suppliers={suppliers} />
        </>
      )}
    </AdminShell>
  );
}
