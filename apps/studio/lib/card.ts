/** Card form checks for the sign-up card step. The card is never sent anywhere or stored (no payment gateway yet). */
export const cardDigits = (v: string) => v.replace(/\D/g, "").slice(0, 19);

/** "4111111111111111" -> "4111 1111 1111 1111" */
export const formatCardNumber = (v: string) => cardDigits(v).replace(/(\d{4})(?=\d)/g, "$1 ");

/** Luhn checksum, 13-19 digits (Visa, Mastercard, RuPay, Amex...). */
export function luhnValid(v: string): boolean {
  const d = cardDigits(v);
  if (d.length < 13) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

/** "0729" or "07/29" -> "07/29" while typing. */
export const formatExpiry = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

/** MM/YY that is a real month and not before the current month. */
export function expiryValid(v: string, now = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return false;
  const month = Number(m[1]), year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

/** Amex (34/37) has a 4-digit CVV, other cards 3. */
export const cvvValid = (cvv: string, number: string) => new RegExp(`^\\d{${/^3[47]/.test(cardDigits(number)) ? 4 : 3}}$`).test(cvv);
