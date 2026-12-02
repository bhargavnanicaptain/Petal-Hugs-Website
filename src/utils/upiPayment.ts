
import { paymentConfig } from "../config/payment";

export function createUpiLink(amount: number, orderId: string) {
  const params = {
    pa: paymentConfig.upiId,
    pn: paymentConfig.merchantName,
    tr: orderId,
    tn: `Petal Hugs Order ${orderId}`,
    am: amount.toFixed(2),
    cu: paymentConfig.currency,
  };

  const query = Object.entries(params)
    .map(
      ([key, value]) =>
        `${key}=${encodeURIComponent(value)}`
    )
    .join("&");

  return `upi://pay?${query}`;
}
