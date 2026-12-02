
import { buildUpiLink } from "./upi";

/**
 * Creates the same UPI payment link used by the working QR code.
 * This keeps the payee name, UPI ID, amount and payment note identical.
 */
export function createUpiLink(
  amount: number,
  orderId: string
): string {
  return buildUpiLink(amount, orderId);
}
