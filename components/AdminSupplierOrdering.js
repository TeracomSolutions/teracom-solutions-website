"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminSupplierOrdering({ supplierId, initial }) {
  const router = useRouter();

  // State for form fields
  const [zohoVendorName, setZohoVendorName] = useState(initial?.zoho_vendor_name || '');
  const [zohoVendorId, setZohoVendorId] = useState(initial?.zoho_vendor_id || '');
  const [poEmail, setPoEmail] = useState(initial?.po_email || '');
  const [accountNumber, setAccountNumber] = useState(initial?.account_number || '');
  const [dropShip, setDropShip] = useState(initial?.drop_ship || false);
  const [ownPaperwork, setOwnPaperwork] = useState(initial?.own_paperwork || false);
  const [paperworkWording, setPaperworkWording] = useState(initial?.paperwork_wording || '');
  const [autoSendPos, setAutoSendPos] = useState(initial?.auto_send_pos || false);
  const [contactId, setContactId] = useState(initial?.po_contact_person_id || '');
  const [contacts, setContacts] = useState(null);
  const [freight, setFreight] = useState(initial?.po_freight_cents != null ? (initial.po_freight_cents / 100).toFixed(2) : '');

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [findText, setFindText] = useState(initial?.name || '');
  const [found, setFound] = useState(null);
  const [finding, setFinding] = useState(false);
  const [findError, setFindError] = useState('');

  // The people on this supplier's Zoho account, to choose who purchase orders go to. Zoho is the one place they are
  // changed (Robert, 15 December 2026): here they are read only, with Refresh and a link to the vendor in Zoho.
  function loadContacts() {
    setContacts(null);
    return fetch(`/api/admin/suppliers/${supplierId}/ordering/zoho-contacts`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => setContacts(ok ? data : { contacts: [], error: data.error || data.detail || 'Could not read the people from Zoho.' }))
      .catch(() => setContacts({ contacts: [], error: 'Could not read the people from Zoho.' }));
  }
  useEffect(() => {
    if (!initial?.zoho_vendor_id) return;
    loadContacts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supplierId, initial?.zoho_vendor_id]);


  // Find in Zoho: search the vendors in Zoho Books and pick one, so nobody has to copy an ID out of Zoho.
  async function findInZoho() {
    setFinding(true);
    setFindError('');
    setFound(null);
    try {
      const res = await fetch(`/api/admin/suppliers/zoho-vendors?q=${encodeURIComponent(findText.trim())}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.detail || 'Zoho Books did not answer.');
      setFound(data.vendors || []);
    } catch (err) {
      setFindError(err.message);
    } finally {
      setFinding(false);
    }
  }

  function pickVendor(vendor) {
    setZohoVendorName(vendor.name);
    setZohoVendorId(vendor.id);
    if (!poEmail && vendor.email) setPoEmail(vendor.email);
    setFound(null);
    setMessage(`${vendor.name} picked. Check the purchase order email, then press Save.`);
  }

  // Not linked yet: look the supplier up in Zoho by its name straight away. Exactly one match is picked (press Save);
  // several are listed to choose from.
  useEffect(() => {
    if (initial?.zoho_vendor_id || !initial?.name || initial.name.trim().length < 2) return;
    let alive = true;
    fetch(`/api/admin/suppliers/zoho-vendors?q=${encodeURIComponent(initial.name.trim())}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!alive || !ok) return;
        const vendors = data.vendors || [];
        if (vendors.length === 1) pickVendor(vendors[0]);
        else setFound(vendors);
      })
      .catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supplierId]);

  // Handle form submission
  async function handleSubmit(e) {
    e.preventDefault();
    const freightText = String(freight || '').replace(/[$,\s]/g, '');
    // Blank: the standard freight on System > Connections applies (nothing is sent). 0: no freight for this supplier.
    const freightCents = freightText === '' ? undefined : Math.round(Number(freightText) * 100);
    if (freightCents !== undefined && (!Number.isFinite(freightCents) || freightCents < 0 || freightCents > 100000)) {
      setError('Freight must be an amount from $0 to $1,000.');
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch(`/api/admin/suppliers/${supplierId}/ordering`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zoho_vendor_name: zohoVendorName,
          zoho_vendor_id: zohoVendorId,
          po_email: poEmail,
          account_number: accountNumber,
          drop_ship: dropShip,
          own_paperwork: ownPaperwork,
          paperwork_wording: paperworkWording,
          po_freight_cents: freightCents,
          po_contact_person_id: contactId,
          auto_send_pos: initial?.auto_send_unlocked ? autoSendPos : undefined
        })
      });

      const data = await res.json();

      if (res.ok) {
        // Update form values with response
        setZohoVendorName(data.zoho_vendor_name);
        setZohoVendorId(data.zoho_vendor_id);
        setPoEmail(data.po_email);
        setAccountNumber(data.account_number);
        setDropShip(data.drop_ship);
        setOwnPaperwork(data.own_paperwork);
        setPaperworkWording(data.paperwork_wording);
        setAutoSendPos(data.auto_send_pos);
        setContactId(data.po_contact_person_id || '');
        setFreight(data.po_freight_cents != null ? (data.po_freight_cents / 100).toFixed(2) : '');

        setMessage('Saved');
      } else {
        setError(data.error || 'An error occurred');
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setBusy(false);
      router.refresh(); // Refresh to update any potential changes
    }
  }

  return (
    <div className="admin-card">
      <h2 className="admin-heading">Ordering details</h2>
      <p className="admin-muted">What we need to send this supplier a purchase order.</p>

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="mb-3">
          <label htmlFor="findZohoVendor" className="form-label">Find this supplier in Zoho Books</label>
          <div className="bp-inline">
            <input
              type="text"
              id="findZohoVendor"
              className="form-control"
              value={findText}
              placeholder="Part of the supplier's name in Zoho"
              onChange={(e) => setFindText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); findInZoho(); } }}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={findInZoho} disabled={finding || findText.trim().length < 2}>
              {finding ? 'Searching…' : 'Find in Zoho'}
            </button>
          </div>
          {findError && <div className="form-error" role="alert">{findError}</div>}
          {found && found.length === 0 && <div className="admin-muted">No vendor in Zoho matches that name. Try fewer letters, or add the vendor in Zoho Books first.</div>}
          {found && found.length > 0 && (
            <ul className="admin-list">
              {found.map((vendor) => (
                <li key={vendor.id}>
                  <strong>{vendor.name}</strong>
                  {vendor.company && vendor.company !== vendor.name ? ` (${vendor.company})` : ''}
                  {vendor.email ? `, ${vendor.email}` : ''}
                  {!vendor.active ? ' (inactive in Zoho)' : ''}{' '}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => pickVendor(vendor)}>Use this one</button>
                </li>
              ))}
            </ul>
          )}
          <div className="admin-muted">Fills in the vendor name and ID below (and the email, if it is empty). Press Save afterwards.</div>
        </div>

        <div className="mb-3">
          <label htmlFor="zohoVendorName" className="form-label">Zoho vendor name</label>
          <input
            type="text"
            id="zohoVendorName"
            className="form-control"
            value={zohoVendorName}
            readOnly
          />
        </div>

        <div className="mb-3">
          <label htmlFor="zohoVendorId" className="form-label">Zoho vendor ID</label>
          <input
            type="text"
            id="zohoVendorId"
            className="form-control"
            value={zohoVendorId}
            readOnly
          />
        </div>

        <div className="mb-3">
          <label htmlFor="poEmail" className="form-label">Purchase order email (from the person chosen below)</label>
          <input
            type="email"
            id="poEmail"
            className="form-control"
            value={poEmail}
            readOnly
          />
        </div>

        <div className="mb-3">
          <label htmlFor="accountNumber" className="form-label">Our account number with them</label>
          <input
            type="text"
            id="accountNumber"
            className="form-control"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
        </div>

        <div className="mb-3 form-check">
          <input
            type="checkbox"
            id="dropShip"
            className="form-check-input"
            checked={dropShip}
            onChange={(e) => setDropShip(e.target.checked)}
          />
          <label htmlFor="dropShip" className="form-check-label">Drop ship: this supplier ships straight to our customers</label>
        </div>

        <div className="mb-3 form-check">
          <input
            type="checkbox"
            id="ownPaperwork"
            className="form-check-input"
            checked={ownPaperwork}
            onChange={(e) => setOwnPaperwork(e.target.checked)}
          />
          <label htmlFor="ownPaperwork" className="form-check-label">Ship with our paperwork: no distributor paperwork in the parcel</label>
        </div>

        <div className="mb-3">
          <label htmlFor="poContact" className="form-label">Send purchase orders to</label>
          {!initial?.zoho_vendor_id ? (
            <div className="admin-muted">Link the supplier to its Zoho vendor first (Find in Zoho), then the people on its Zoho account appear here.</div>
          ) : contacts === null ? (
            <div className="admin-muted">Reading the people on this supplier&apos;s Zoho account...</div>
          ) : contacts.error ? (
            <div className="form-error">{contacts.error}</div>
          ) : (
            <div id="poContact" role="radiogroup" aria-label="Send purchase orders to">
              {contacts.chosen_missing || (contactId && !(contacts.contacts || []).some((p) => p.id === contactId)) ? (
                <div className="form-error" role="alert">The person chosen before is no longer on this supplier&apos;s Zoho vendor. Nothing is sent until you choose again and Save.</div>
              ) : null}
              {(contacts.contacts || []).map((p) => (
                <label key={p.id} className="form-check" style={{ display: 'block' }}>
                  <input type="radio" name="poContact" className="form-check-input" value={p.id} disabled={!p.email}
                    checked={contactId === p.id} onChange={() => { setContactId(p.id); if (p.email) setPoEmail(p.email); }} />{' '}
                  {p.name || p.email}{p.email ? ` (${p.email})` : ' (no email in Zoho)'}{p.primary ? ', primary in Zoho' : ''}
                </label>
              ))}
              {(contacts.contacts || []).length === 0 ? <div className="admin-muted">No people on this vendor in Zoho yet. Add them in Zoho, then Refresh.</div> : null}
              <div className="admin-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadContacts}>Refresh from Zoho</button>
                {contacts.zoho_url ? <a className="btn btn-secondary btn-sm" href={contacts.zoho_url} target="_blank" rel="noopener noreferrer">Open in Zoho</a> : null}
              </div>
            </div>
          )}
          <div className="admin-muted">One person on the supplier&apos;s Zoho account gets each purchase order. Contacts are changed in Zoho only: fix them there, then Refresh. Press Save after choosing.</div>
        </div>

        <div className="mb-3">
          <label htmlFor="poFreight" className="form-label">Freight on each purchase order ($, ex GST)</label>
          <input
            type="text"
            inputMode="decimal"
            id="poFreight"
            className="form-control"
            placeholder="blank = the standard freight; 0 = none"
            value={freight}
            onChange={(e) => setFreight(e.target.value)}
          />
          <div className="admin-muted">Added to every purchase order to this supplier as a Freight line, booked to the freight account chosen on System &gt; Connections, Zoho order flow. It is an estimate: the supplier tells us if it is different.</div>
        </div>

        <div className="mb-3">
          <label htmlFor="paperworkWording" className="form-label">Wording for the purchase order</label>
          <textarea
            id="paperworkWording"
            className="form-control"
            rows="3"
            value={paperworkWording}
            onChange={(e) => setPaperworkWording(e.target.value)}
          ></textarea>
          <div className="admin-muted">It is put on the purchase order when the box above is ticked; for example: Please ship direct to the address shown and do not include any distributor invoice, delivery docket, price list or paperwork in the parcel; our paperwork travels with the goods.</div>
        </div>

        <div className="mb-3 form-check">
          <input
            type="checkbox"
            id="autoSendPos"
            className="form-check-input"
            checked={autoSendPos}
            onChange={(e) => setAutoSendPos(e.target.checked)}
            disabled={!initial?.auto_send_unlocked}
          />
          <label htmlFor="autoSendPos" className="form-check-label">Send purchase orders automatically</label>
          {!initial?.auto_send_unlocked && (
            <div className="admin-muted">Locked</div>
          )}
        </div>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="admin-muted">
            {message}
          </div>
        )}

        <div className="admin-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}