"use client";

export default function Error({ retry }) {
  return (
    <div className="container section">
      <div className="form-error">
        <h1>Something went wrong</h1>
        <p>We hit an unexpected error loading this page. Please try again.</p>
        {/* retry() fetches the page again; reset() only draws the failed answer again (Next.js error.js docs). */}
        <button className="btn btn-primary" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </div>
  );
}