
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart, type CartItem } from "../context/CartContext";
import { siteConfig } from "../config/siteConfig";
import { buildUpiQrDataUrl } from "../utils/upi";
import {
  buildOrderWhatsAppLink,
  generateOrderId,
} from "../utils/receipt";

type Step = "pay" | "receipt";

interface OrderSnapshot {
  orderId: string;
  items: CartItem[];
  total: number;
  timestamp: string;
}

export default function CheckoutModal() {
  const {
    items,
    totalPrice,
    isCheckoutOpen,
    closeCheckout,
    clearCart,
  } = useCart();

  const [step, setStep] = useState<Step>("pay");
  const [snapshot, setSnapshot] = useState<OrderSnapshot | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);

  // Create a UPI payment link using the current order details.
  const upiPaymentLink = snapshot
    ? `upi://pay?${new URLSearchParams({
        pa: siteConfig.payment.upiId,
        pn: siteConfig.brand.name,
        tr: snapshot.orderId,
        tn: `Petal Hugs Order ${snapshot.orderId}`,
        am: snapshot.total.toFixed(2),
        cu: "INR",
      }).toString()}`
    : "";

  // When the modal opens, lock in an order ID and cart snapshot.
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

  // Generate the QR code for this order's total.
  useEffect(() => {
    if (!snapshot) return;

    let cancelled = false;

    setQrError(false);
    setQrDataUrl(null);

    buildUpiQrDataUrl(snapshot.total, snapshot.orderId)
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [snapshot]);

  function handleClose() {
    closeCheckout();

    // Reset after the close animation finishes.
    setTimeout(() => {
      setStep("pay");
      setSnapshot(null);
      setQrDataUrl(null);
      setQrError(false);
    }, 300);
  }

  function handlePaid() {
    if (!snapshot) return;

    window.open(
      buildOrderWhatsAppLink(
        snapshot.items,
        snapshot.total,
        snapshot.orderId
      ),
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

                {/* Modal Header */}
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-display text-2xl text-maroon">
                    Complete Your Payment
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

                {/* Order ID */}
                <p className="text-sm text-maroon/60 mb-4">
                  Order ID:{" "}
                  <span className="font-medium">
                    {snapshot.orderId}
                  </span>
                </p>

                {/* Order Summary */}
                <div className="bg-cream rounded-2xl p-4 mb-5 max-h-40 overflow-y-auto">
                  {snapshot.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between text-sm text-maroon/80 py-1"
                    >
                      <span>
                        {item.name} x{item.qty}
                      </span>

                      <span>
                        ₹{item.price * item.qty}
                      </span>
                    </div>
                  ))}

                  <div className="flex justify-between text-maroon font-semibold pt-2 mt-2 border-t border-blush/50">
                    <span>Total</span>
                    <span>₹{snapshot.total}</span>
                  </div>
                </div>

                {/* ================================= */}
                {/* DIRECT UPI APP PAYMENT */}
                {/* ================================= */}

                <div className="bg-cream rounded-2xl p-5 mb-5 text-center">

                  <h4 className="font-display text-xl text-maroon mb-2">
                    Pay Using UPI Apps
                  </h4>

                  <p className="text-xs text-maroon/60 mb-4">
                    Choose your preferred payment application.
                  </p>

                  {/* UPI App Names */}
                  <div className="flex justify-center items-center gap-3 mb-4 flex-wrap">

                    <span className="text-sm font-medium text-maroon">
                      PhonePe
                    </span>

                    <span className="text-blush">
                      •
                    </span>

                    <span className="text-sm font-medium text-maroon">
                      Google Pay
                    </span>

                    <span className="text-blush">
                      •
                    </span>

                    <span className="text-sm font-medium text-maroon">
                      Paytm
                    </span>

                  </div>

                  {/* Pay Now Button */}
                  <a
                    href={upiPaymentLink}
                    aria-label="Pay now using a UPI application"
                    className="block w-full px-6 py-4 rounded-full bg-maroon text-cream font-semibold shadow-lg hover:bg-maroon-dark hover:shadow-xl hover:-translate-y-0.5 transition-all"
                  >
                    <span className="flex items-center justify-center gap-2">
                      <span>₹</span>
                      Pay Now with UPI Apps
                    </span>
                  </a>

                  <p className="text-xs text-maroon/50 mt-3">
                    Opens a compatible UPI payment app on your device.
                  </p>

                </div>

                {/* ================================= */}
                {/* ALTERNATIVE QR PAYMENT */}
                {/* ================================= */}

                <div className="text-center mb-3">

                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex-1 border-t border-blush" />

                    <span className="text-xs text-maroon/50 font-medium">
                      OR SCAN & PAY
                    </span>

                    <div className="flex-1 border-t border-blush" />
                  </div>

                  <p className="text-xs text-maroon/60">
                    Scan using another device to complete payment.
                  </p>

                </div>

                {/* Existing Dynamic QR Code */}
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
                        Scan with Google Pay, PhonePe, Paytm,
                        or any UPI app.

                        <br />

                        UPI ID: {siteConfig.payment.upiId}
                      </p>
                    </>

                  ) : (

                    <div className="w-48 h-48 rounded-2xl bg-blush/30 animate-pulse" />

                  )}

                </div>

                {/* ================================= */}
                {/* WHATSAPP PAYMENT NOTIFICATION */}
                {/* ================================= */}

                <button
                  type="button"
                  onClick={handlePaid}
                  className="w-full px-6 py-3 rounded-full bg-[#25D366] text-white font-medium shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all mb-2"
                >
                  💬 I've Paid — Notify on WhatsApp
                </button>

                <p className="text-xs text-maroon/50 text-center">
                  This sends your order details to Petal Hugs on
                  WhatsApp so we can confirm your payment and
                  arrange delivery.
                </p>

              </div>

            ) : (

              /* ================================= */
              /* ORDER RECEIPT */
              /* ================================= */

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

                {/* Printable Receipt */}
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

                  {/* Order ID */}
                  <div className="text-sm text-maroon/70 mb-3 flex justify-between">

                    <span>Order ID</span>

                    <span className="font-medium text-maroon">
                      {snapshot.orderId}
                    </span>

                  </div>

                  {/* Order Date */}
                  <div className="text-sm text-maroon/70 mb-4 flex justify-between">

                    <span>Date</span>

                    <span className="font-medium text-maroon">
                      {snapshot.timestamp}
                    </span>

                  </div>

                  {/* Receipt Items */}
                  <div className="border-t border-blush/50 pt-3">

                    {snapshot.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm text-maroon/80 py-1"
                      >

                        <span>
                          {item.name} x{item.qty}
                        </span>

                        <span>
                          ₹{item.price * item.qty}
                        </span>

                      </div>
                    ))}

                  </div>

                  {/* Total */}
                  <div className="flex justify-between text-maroon font-semibold pt-3 mt-3 border-t border-blush/50 text-base">

                    <span>Order Total</span>

                    <span>₹{snapshot.total}</span>

                  </div>

                  <p className="text-xs text-maroon/60 text-center mt-5">
                    Thank you for shopping with Petal Hugs!
                    We've received your order details on WhatsApp
                    and will confirm your payment shortly.
                  </p>

                </div>

                {/* Receipt Actions */}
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
