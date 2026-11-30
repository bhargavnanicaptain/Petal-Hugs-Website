import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart, type CartItem } from "../context/CartContext";
import { siteConfig } from "../config/siteConfig";
import { buildUpiQrDataUrl } from "../utils/upi";
import { buildOrderWhatsAppLink, generateOrderId } from "../utils/receipt";

type Step = "pay" | "receipt";

interface OrderSnapshot {
  orderId: string;
  items: CartItem[];
  total: number;
  timestamp: string;
}

export default function CheckoutModal() {
  const { items, totalPrice, isCheckoutOpen, closeCheckout, clearCart } =
    useCart();

  const [step, setStep] = useState<Step>("pay");
  const [snapshot, setSnapshot] = useState<OrderSnapshot | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);

  // When the modal opens, lock in an order ID + snapshot of the cart so
  // the receipt stays stable even after the cart is cleared.
  useEffect(() => {
    if (isCheckoutOpen && !snapshot) {
      const orderId = generateOrderId();
      setSnapshot({
        orderId,
        items,
        total: totalPrice,
        timestamp: new Date().toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheckoutOpen]);

  // Generate the UPI QR code for this order's total.
  useEffect(() => {
    if (!snapshot) return;
    let cancelled = false;
    setQrError(false);
    buildUpiQrDataUrl(snapshot.total, snapshot.orderId)
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [snapshot]);

  function handleClose() {
    closeCheckout();
    // Reset for next time, after the close animation finishes.
    setTimeout(() => {
      setStep("pay");
      setSnapshot(null);
      setQrDataUrl(null);
    }, 300);
  }

  function handlePaid() {
    if (!snapshot) return;
    window.open(
      buildOrderWhatsAppLink(snapshot.items, snapshot.total, snapshot.orderId),
      "_blank"
    );
    clearCart();
    setStep("receipt");
  }

  return (
    <AnimatePresence>
      {isCheckoutOpen && snapshot && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-maroon-dark/70 backdrop-blur-sm" />

          <motion.div
            className="relative bg-ivory rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3 }}
          >
            {step === "pay" ? (
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-display text-2xl text-maroon">
                    Scan &amp; Pay
                  </h3>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close checkout"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-maroon hover:bg-blush/50 transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-sm text-maroon/60 mb-4">
                  Order ID: <span className="font-medium">{snapshot.orderId}</span>
                </p>

                <div className="bg-cream rounded-2xl p-4 mb-5 max-h-40 overflow-y-auto">
                  {snapshot.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between text-sm text-maroon/80 py-1"
                    >
                      <span>
                        {item.name} x{item.qty}
                      </span>
                      <span>₹{item.price * item.qty}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-maroon font-semibold pt-2 mt-2 border-t border-blush/50">
                    <span>Total</span>
                    <span>₹{snapshot.total}</span>
                  </div>
                </div>

                <div className="flex flex-col items-center mb-5">
                  {qrError ? (
                    <p className="text-sm text-maroon/60 text-center">
                      Couldn't generate the QR code. You can still pay
                      directly to UPI ID:{" "}
                      <span className="font-medium">
                        {siteConfig.payment.upiId}
                      </span>
                    </p>
                  ) : qrDataUrl ? (
                    <>
                      <img
                        src={qrDataUrl}
                        alt="Scan this QR code with any UPI app to pay"
                        className="w-48 h-48 rounded-2xl shadow-md"
                      />
                      <p className="text-xs text-maroon/60 mt-3 text-center">
                        Scan with GPay, PhonePe, Paytm, or any UPI app.
                        <br />
                        UPI ID: {siteConfig.payment.upiId}
                      </p>
                    </>
                  ) : (
                    <div className="w-48 h-48 rounded-2xl bg-blush/30 animate-pulse" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={handlePaid}
                  className="w-full px-6 py-3 rounded-full bg-[#25D366] text-white font-medium shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all mb-2"
                >
                  💬 I've Paid — Notify on WhatsApp
                </button>
                <p className="text-xs text-maroon/50 text-center">
                  This sends your order details to Petal Hugs on WhatsApp so
                  we can confirm your payment and arrange delivery.
                </p>
              </div>
            ) : (
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5 print:hidden">
                  <h3 className="font-display text-2xl text-maroon">
                    Order Placed!
                  </h3>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close receipt"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-maroon hover:bg-blush/50 transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <div className="printable-receipt bg-cream rounded-2xl p-6 mb-5">
                  <div className="text-center mb-4">
                    <img
                      src={siteConfig.brand.logo}
                      alt={siteConfig.brand.name}
                      className="w-14 h-14 rounded-full object-contain mx-auto mb-2"
                    />
                    <p className="font-display text-lg text-maroon">
                      {siteConfig.brand.name}
                    </p>
                    <p className="text-xs text-maroon/60">
                      Order Receipt
                    </p>
                  </div>

                  <div className="text-sm text-maroon/70 mb-3 flex justify-between">
                    <span>Order ID</span>
                    <span className="font-medium text-maroon">
                      {snapshot.orderId}
                    </span>
                  </div>
                  <div className="text-sm text-maroon/70 mb-4 flex justify-between">
                    <span>Date</span>
                    <span className="font-medium text-maroon">
                      {snapshot.timestamp}
                    </span>
                  </div>

                  <div className="border-t border-blush/50 pt-3">
                    {snapshot.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm text-maroon/80 py-1"
                      >
                        <span>
                          {item.name} x{item.qty}
                        </span>
                        <span>₹{item.price * item.qty}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between text-maroon font-semibold pt-3 mt-3 border-t border-blush/50 text-base">
                    <span>Total Paid</span>
                    <span>₹{snapshot.total}</span>
                  </div>

                  <p className="text-xs text-maroon/60 text-center mt-5">
                    Thank you for shopping with Petal Hugs! We've received
                    your order details on WhatsApp and will confirm your
                    payment shortly.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 px-5 py-3 rounded-full bg-maroon text-cream font-medium shadow-md hover:bg-maroon-dark transition-colors"
                  >
                    🖨️ Print / Save as PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex-1 px-5 py-3 rounded-full border border-maroon text-maroon font-medium hover:bg-blush/30 transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
