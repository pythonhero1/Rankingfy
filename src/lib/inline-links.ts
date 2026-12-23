/** Turns plain text with [anchor](/path/) links into safe HTML. Only internal paths and https URLs are linked. */
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const inlineLinks = (text: string) =>
  esc(text).replace(/\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g, (_m, label, href) => `<a href="${href}" class="link">${label}</a>`);
