// Twilio request-signature validation (no SDK needed).
// Twilio signs each webhook: base64( HMAC-SHA1( authToken, url + sorted(k+v)... ) ).
// Docs: https://www.twilio.com/docs/usage/security#validating-requests
import crypto from "crypto";

export function isValidTwilioSignature(
  authToken: string,
  signature: string | null,
  url: string,
  params: Record<string, string>,
): boolean {
  if (!signature) return false;
  const data =
    url +
    Object.keys(params)
      .sort()
      .map((k) => k + params[k])
      .join("");
  const expected = crypto
    .createHmac("sha1", authToken)
    .update(Buffer.from(data, "utf-8"))
    .digest("base64");
  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
