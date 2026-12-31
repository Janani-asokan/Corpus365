/**
 * Google Tag Manager on every page (rendered once, from the root layout).
 * The container ID can be overridden with NEXT_PUBLIC_GTM_ID; an empty value turns it off.
 */
const GTM_ID = (process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-WN3BG3R9").trim();
const valid = /^GTM-[A-Z0-9]{4,12}$/.test(GTM_ID);

export function GoogleTagManagerHead() {
  if (!valid) return null;
  // The snippet supplied for the site, plus the "gtm.start" event Tag Manager needs to fire page-view triggers.
  const init = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`;
  return (
    <>
      <script id="gtm-init" dangerouslySetInnerHTML={{ __html: init }} />
      <script async src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} />
    </>
  );
}

/** Lets Tag Manager count visitors who have JavaScript turned off. */
export function GoogleTagManagerNoScript() {
  if (!valid) return null;
  return (
    <noscript>
      <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
    </noscript>
  );
}
