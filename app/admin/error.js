'use client';

// Shown when a console page cannot be loaded, instead of the shop's own error page.
export default function AdminError({ retry }) {
  return (
    <main id="main-content" className="admin-main">
      <section className="admin-section admin-content">
        <div className="form-error" role="alert">
          <h1>This page could not be loaded</h1>
          <p>Something went wrong or the backend did not answer in time. Please try again.</p>
        </div>
        <div className="admin-actions">
          <button type="button" className="btn btn-primary" onClick={() => retry()}>Try again</button>
          {/* A full page load, so a console left in a bad state starts clean. */}
          <a className="btn btn-secondary" href="/admin">Console home</a>
        </div>
      </section>
    </main>
  );
}
