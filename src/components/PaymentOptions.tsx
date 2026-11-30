
"use client";

import { QRCodeSVG } from "qrcode.react";
import { createUpiLink } from "../utils/upiPayment";

interface PaymentOptionsProps {
  amount: number;
  orderId: string;
}

export default function PaymentOptions({
  amount,
  orderId,
}: PaymentOptionsProps) {
  const upiLink = createUpiLink(amount, orderId);

  return (
    <section className="space-y-5">
      <h2 className="text-xl font-semibold">
        Choose Your Payment Method
      </h2>

      <p className="text-lg font-bold">
        ₹{amount.toFixed(2)}
      </p>

      {/* Mobile payment */}
      <div className="md:hidden">
        <a
          href={upiLink}
          className="block w-full rounded-xl bg-purple-600
          px-6 py-4 text-center font-semibold text-white"
        >
          Pay Now with UPI
        </a>

        <p className="mt-2 text-sm text-gray-500">
          Opens a compatible UPI payment app.
        </p>
      </div>

      {/* Desktop QR payment */}
      <div className="hidden md:flex flex-col items-center
        gap-3 rounded-xl border p-6">

        <p className="font-medium">
          Scan and Pay using any UPI app
        </p>

        <QRCodeSVG
          value={upiLink}
          size={220}
          level="H"
        />

        <p className="text-sm text-gray-500">
          Scan using PhonePe, Google Pay or Paytm.
        </p>
      </div>

      <p className="text-center text-xs text-gray-500">
        Secure payment through your preferred UPI app.
      </p>
    </section>
  );
}
