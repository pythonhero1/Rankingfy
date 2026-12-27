/**
 * Contact and data-handling details used by the footer, contact page and legal pages. Edit company.json only.
 * Business registration details are not published (owner decision, 2026-12-27).
 * Empty values are left out of the page; they never render as placeholders.
 */
import data from './company.json';
export const COMPANY = {
  /** Public enquiry and privacy email. When empty, pages point to the contact form instead. */
  email: data.contactEmail.trim(),
  /** Name of the service that delivers form submissions. When empty, the privacy notice describes it generically. */
  leadService: data.leadServiceName.trim(),
  retentionMonths: data.retentionMonths,
  legalReviewed: new Date(data.legalReviewed),
};
export const WHO_WE_ARE = 'This website is run by Rankingfy, a UK SEO and AI search agency.';
