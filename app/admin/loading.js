// Shown while a console page waits for the backend.
export default function AdminLoading() {
  return (
    <main id="main-content" className="admin-main">
      <section className="admin-section admin-content">
        <p role="status" className="admin-muted">Loading…</p>
      </section>
    </main>
  );
}
