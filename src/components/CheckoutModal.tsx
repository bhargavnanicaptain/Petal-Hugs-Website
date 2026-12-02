import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart, type CartItem } from "../context/CartContext";
import { siteConfig } from "../config/siteConfig";
import { buildUpiQrDataUrl } from "../utils/upi";
import {
  buildOrderWhatsAppLink,
  generateOrderId,
  type CustomerDetails,
} from "../utils/receipt";

type Step = "details" | "pay" | "receipt";

interface OrderSnapshot {
  orderId: string;
  items: CartItem[];
  total: number;
  timestamp: string;
}

const EMPTY_CUSTOMER: CustomerDetails = {
  name: "",
  phone: "",
  address: "",
  pincode: "",
  notes: "",
};

const DRAFT_KEY = "petalhugs_checkout_draft";

function loadDraft(): CustomerDetails {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_CUSTOMER;
    return { ...EMPTY_CUSTOMER, ...JSON.parse(raw) };
  } catch {
    return EMPTY_CUSTOMER;
  }
}

function saveDraft(customer: CustomerDetails) {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(customer));
  } catch {
    // Non-critical convenience only — fine to silently skip if unavailable.
  }
}

export default function CheckoutModal() {
  const { items, totalPrice, isCheckoutOpen, closeCheckout, clearCart } =
    useCart();

  const [step, setStep] = useState<Step>("details");
  const [snapshot, setSnapshot] = useState<OrderSnapshot | null>(null);
  const [customer, setCustomer] = useState<CustomerDetails>(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerDetails, string>>>({});
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);

  // When the modal opens, lock in an order ID + snapshot of the cart so
  // the receipt stays stable even after the cart is cleared, and load any
  // saved draft of the customer's delivery details.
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
      setCustomer(loadDraft());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheckoutOpen]);

  // Generate the UPI QR code once we reach the payment step.
  useEffect(() => {
    if (step !== "pay" || !snapshot) return;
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
  }, [step, snapshot]);

  function handleClose() {
    closeCheckout();
    // Reset for next time, after the close animation finishes.
    setTimeout(() => {
      setStep("details");
      setSnapshot(null);
      setQrDataUrl(null);
      setErrors({});
    }, 300);
  }

  function updateField(field: keyof CustomerDetails, value: string) {
    const next = { ...customer, [field]: value };
    setCustomer(next);
    saveDraft(next);
  }

  function validateDetails(): boolean {
    const nextErrors: Partial<Record<keyof CustomerDetails, string>> = {};
    if (!customer.name.trim()) nextErrors.name = "Please enter your name.";
    const digits = customer.phone.replace(/\D/g, "");
    if (digits.length < 10) nextErrors.phone = "Enter a valid 10-digit phone number.";
    if (!customer.address.trim())
      nextErrors.address = "Please enter your delivery address.";
    if (customer.pincode && !/^\d{4,8}$/.test(customer.pincode.trim()))
      nextErrors.pincode = "Enter a valid pincode.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleContinueToPay() {
    if (validateDetails()) setStep("pay");
  }

  function handlePaid() {
    if (!snapshot) return;
    window.open(
      buildOrderWhatsAppLink(
        snapshot.items,
        snapshot.total,
        snapshot.orderId,
        customer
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
            {step === "details" && (
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-display text-2xl text-maroon">
                    Delivery Details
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

                <div className="bg-cream rounded-2xl p-4 mb-5 max-h-36 overflow-y-auto">
                  <p className="text-xs uppercase tracking-wide text-maroon/50 font-semibold mb-2">
                    Your Order ({snapshot.items.reduce((s, i) => s + i.qty, 0)}{" "}
                    item{snapshot.items.reduce((s, i) => s + i.qty, 0) === 1 ? "" : "s"})
                  </p>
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

                <form
                  className="flex flex-col gap-3.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleContinueToPay();
                  }}
                  noValidate
                >
                  <div>
                    <label className="text-sm text-maroon/70 font-medium mb-1 block">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={customer.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="Your name"
                      className="w-full px-4 py-2.5 rounded-xl border border-blush/60 bg-white/70 text-maroon placeholder:text-maroon/40 focus:outline-none focus:ring-2 focus:ring-gold"
                    />
                    {errors.name && (
                      <p className="text-xs text-red-600 mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm text-maroon/70 font-medium mb-1 block">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={customer.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-4 py-2.5 rounded-xl border border-blush/60 bg-white/70 text-maroon placeholder:text-maroon/40 focus:outline-none focus:ring-2 focus:ring-gold"
                    />
                    {errors.phone && (
                      <p className="text-xs text-red-600 mt-1">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm text-maroon/70 font-medium mb-1 block">
                      Delivery Address
                    </label>
                    <textarea
                      value={customer.address}
                      onChange={(e) => updateField("address", e.target.value)}
                      placeholder="House/flat no., street, area, city, state"
                      rows={3}
                      className="w-full px-4 py-2.5 rounded-xl border border-blush/60 bg-white/70 text-maroon placeholder:text-maroon/40 focus:outline-none focus:ring-2 focus:ring-gold resize-none"
                    />
                    {errors.address && (
                      <p className="text-xs text-red-600 mt-1">{errors.address}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm text-maroon/70 font-medium mb-1 block">
                      Pincode{" "}
                      <span className="text-maroon/40 font-normal">
                        (optional)
                      </span>
                    </label>
                    <input
                      type="text"
                      value={customer.pincode}
                      onChange={(e) => updateField("pincode", e.target.value)}
                      placeholder="e.g. 572101"
                      className="w-full px-4 py-2.5 rounded-xl border border-blush/60 bg-white/70 text-maroon placeholder:text-maroon/40 focus:outline-none focus:ring-2 focus:ring-gold"
                    />
                    {errors.pincode && (
                      <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm text-maroon/70 font-medium mb-1 block">
                      Delivery Note{" "}
                      <span className="text-maroon/40 font-normal">
                        (optional)
                      </span>
                    </label>
                    <input
                      type="text"
                      value={customer.notes}
                      onChange={(e) => updateField("notes", e.target.value)}
                      placeholder="Landmark, preferred time, gift message, etc."
                      className="w-full px-4 py-2.5 rounded-xl border border-blush/60 bg-white/70 text-maroon placeholder:text-maroon/40 focus:outline-none focus:ring-2 focus:ring-gold"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 px-6 py-3 rounded-full bg-maroon text-cream font-medium shadow-lg hover:bg-maroon-dark transition-colors"
                  >
                    Continue to Payment →
                  </button>
                </form>
              </div>
            )}

            {step === "pay" && (
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5">
                  <button
                    type="button"
                    onClick={() => setStep("details")}
                    className="text-sm text-maroon/60 hover:text-maroon"
                  >
                    ← Edit details
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close checkout"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-maroon hover:bg-blush/50 transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <h3 className="font-display text-2xl text-maroon mb-4">
                  Scan &amp; Pay
                </h3>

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
                  This sends your order and delivery details to Petal Hugs on
                  WhatsApp so we can confirm your payment and ship it.
                </p>
              </div>
            )}

            {step === "receipt" && (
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
                    <p className="text-xs text-maroon/60">Order Receipt</p>
                  </div>

                  <div className="text-sm text-maroon/70 mb-1 flex justify-between">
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

                  <div className="border-t border-blush/50 pt-3 mb-4">
                    <p className="text-xs uppercase tracking-wide text-maroon/50 font-semibold mb-1.5">
                      Delivered To
                    </p>
                    <p className="text-sm text-maroon font-medium">
                      {customer.name}
                    </p>
                    <p className="text-sm text-maroon/80">{customer.phone}</p>
                    <p className="text-sm text-maroon/80">
                      {customer.address}
                      {customer.pincode ? ` - ${customer.pincode}` : ""}
                    </p>
                    {customer.notes && (
                      <p className="text-sm text-maroon/60 italic mt-1">
                        Note: {customer.notes}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-blush/50 pt-3">
                    {snapshot.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm text-maroon/80 py-1"
                      >
                        <span>
                          {item.name} x{item.qty} (₹{item.price} each)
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
                    your order and delivery details on WhatsApp and will
                    confirm your payment shortly.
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
