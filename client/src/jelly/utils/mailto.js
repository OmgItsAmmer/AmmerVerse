/** mailto: URI with an encoded subject and body. Opening it only opens a draft. */
export function buildMailto(email, interest, message) {
  const subject = `Project enquiry: ${interest}`;
  const body = `${String(message ?? '').trim() || 'Hi Ammer,'}\n\n(Sent from your portfolio)`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
