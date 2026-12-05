/** Draft-only routes and the owner inputs each one needs before publication. */
export const DRAFTS: Record<string, { title: string; needs: string[] }> = {
  privacy: { title: 'Privacy notice', needs: ['Legal entity name, registration number and registered address', 'Data controller contact and any DPO', 'Lead form processors (CRM, email) and retention periods', 'Lawful bases and data subject rights process', 'International transfer safeguards'] },
  cookies: { title: 'Cookie notice', needs: ['Final analytics vendor and cookies set', 'Consent categories and durations', 'Essential storage list (consent choice, form attribution in session storage)'] },
  terms: { title: 'Website terms', needs: ['Legal entity details', 'Governing law', 'Liability and IP clauses reviewed by a solicitor'] },
  careers: { title: 'Careers', needs: ['Approved roles, salary ranges and hiring process', 'Equal opportunities statement'] },
  podcasts: { title: 'Podcasts', needs: ['Recorded and approved episodes, guest consent'] },
  events: { title: 'Events', needs: ['Confirmed events with dates, venues and registration'] },
  'shopify-web-design': { title: 'Shopify web design', needs: ['Confirmation the service is offered, scope and examples'] },
  'ecommerce-email-marketing': { title: 'E-commerce email marketing', needs: ['Confirmation the service is offered and platform access'] },
  'paid-social': { title: 'Paid social', needs: ['Confirmed platform access and offer scope'] },
  'microsoft-ads': { title: 'Microsoft Ads', needs: ['Confirmed platform access and offer scope'] },
  'reddit-visibility': { title: 'Reddit visibility', needs: ['Approved approach that follows community rules'] },
  'chatgpt-ads': { title: 'ChatGPT ads', needs: ['Confirmed platform availability, access and actual offer'] },
};
