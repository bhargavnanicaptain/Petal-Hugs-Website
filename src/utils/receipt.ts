import { siteConfig } from "../config/siteConfig";
import type { CartItem } from "../context/CartContext";

export interface CustomerDetails {
  name: string;
  phone: string;
  address: string;
  pincode: string;
  notes: string;
}

/**
 * Generates a short human-friendly order ID, e.g. "PH-261130-4821".
 * Not a database ID (there's no backend/database) — just a stable
 * reference number both the customer and Petal Hugs can refer to.
 */
export function generateOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `PH-${yy}${mm}${dd}-${rand}`;
}

/**
 * Builds the WhatsApp message sent to Petal Hugs once the customer has
 * paid via the UPI QR code — lists every item, quantity, the total, and
 * the customer's delivery details, so everything needed to pack and ship
 * the order travels together in one message.
 */
export function buildOrderWhatsAppMessage(
  items: CartItem[],
  total: number,
  orderId: string,
  customer: CustomerDetails
): string {
  const lines = items.map(
    (item) => `• ${item.name} x${item.qty} — ₹${item.price * item.qty}`
  );
  return [
    `Hi Petal Hugs! I've just placed an order and completed the UPI payment.`,
    ``,
    `Order ID: ${orderId}`,
    ...lines,
    ``,
    `Total Paid: ₹${total}`,
    ``,
    `Deliver to:`,
    `${customer.name}`,
    `${customer.phone}`,
    `${customer.address}${customer.pincode ? ` - ${customer.pincode}` : ""}`,
    ...(customer.notes ? [`Note: ${customer.notes}`] : []),
    ``,
    `Please confirm you've received the payment and let me know once it ships. Thank you! 🌸`,
  ].join("\n");
}

export function buildOrderWhatsAppLink(
  items: CartItem[],
  total: number,
  orderId: string,
  customer: CustomerDetails
): string {
  const message = buildOrderWhatsAppMessage(items, total, orderId, customer);
  return `${siteConfig.contact.whatsapp.link}?text=${encodeURIComponent(
    message
  )}`;
}
