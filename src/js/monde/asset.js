/** address of a file of the site: a sub-folder or a preview can put the files elsewhere
 * (`window.__asset`, set before the scripts) */
export const asset = (u) => (typeof window !== 'undefined' && window.__asset ? window.__asset(u) : u);
