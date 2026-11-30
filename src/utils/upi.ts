import QRCode from "qrcode";
import { siteConfig } from "../config/siteConfig";

/**
 * Builds a standard UPI deep link ("upi://pay?...") with the order amount
 * pre-filled. Any UPI app (GPay, PhonePe, Paytm, BHIM, etc.) understands
 * this link — no backend, no payment gateway, just the open NPCI standard.
 */
export function buildUpiLink(amount: number, orderId: string): string {
  const params = new URLSearchParams({
    pa: siteConfig.payment.upiId,
    pn: siteConfig.payment.payeeName,
    am: amount.toFixed(2),
    cu: "INR",
    tn: `Petal Hugs order ${orderId}`,
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Renders the UPI link above as a scannable QR code (a data: URL usable
 * directly as an <img src>). Generated entirely in the browser.
 */
export async function buildUpiQrDataUrl(
  amount: number,
  orderId: string
): Promise<string> {
  const link = buildUpiLink(amount, orderId);
  return QRCode.toDataURL(link, {
    width: 320,
    margin: 1,
    color: { dark: "#7A2E3A", light: "#FFFDF9" },
  });
}
