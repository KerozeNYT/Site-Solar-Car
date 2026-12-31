/**
 * What the visitor has just set in a simulator goes with the buttons that every screen holds: the bar of
 * the phones, the header and the top of the page. `carry(href)`: each of them that leads to the same page
 * takes the link of the simulator's own button (« Prendre RDV » for an SUV, all the windows), so that the
 * golden button never forgets what is on screen.
 */
export function carry(href) {
  const to = new URL(href, location.href);
  for (const a of document.querySelectorAll('.action-bar a, .site-header__quote, .site-header__book, .service-hero .ctas a'))
    if (a.host === to.host && a.pathname === to.pathname) a.setAttribute('href', to.pathname + to.search);
}
