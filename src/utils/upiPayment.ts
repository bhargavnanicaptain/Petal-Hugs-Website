
import { paymentConfig } from "../config/payment";

export function createUpiLink(
  amount: number,
  orderId: string
) {
  const params = new URLSearchParams({
    pa: paymentConfig.upiId,
    pn: paymentConfig.merchantName,
    tr: orderId,
    tn: `Petal Hugs Order ${orderId}`,
    am: amount.toFixed(2),
    cu: paymentConfig.currency,
  });

  return `upi://pay?${params.toString()}`;
}
