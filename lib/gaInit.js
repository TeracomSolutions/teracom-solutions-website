// What Google Analytics is told about a page's address. Pure, so the plain Node test runner can load it.

// Query parameters that can carry a secret or an email address (sign-in, password reset, checkout and
// stop-emails links). Taken out of the address, and of the address the visitor came from, before
// anything is sent.
const PRIVATE_PARAMS = ['token', 'session_id', 't', 'c', 'e'];

/**
 * The stop-emails page is opened from a link with the person's email address in it, and Google's script
 * reads the browser's address itself when the visitor moves on. So nothing is loaded until they leave it.
 */
export function isStopEmailsPath(pathname) {
  return pathname === '/stop-emails';
}

/** The code that starts Google Analytics. */
export function gaInitScript(id) {
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());`
    + `function clean(a){var u=new URL(a);${JSON.stringify(PRIVATE_PARAMS)}.forEach(function(k){u.searchParams.delete(k);});return u.toString();}`
    + `var o={page_location:clean(location.href)},r=document.referrer;`
    + `if(r.indexOf(location.origin+'/')===0&&clean(r)!==r)o.page_referrer=clean(r);`
    + `gtag('config','${id}',o);`;
}
