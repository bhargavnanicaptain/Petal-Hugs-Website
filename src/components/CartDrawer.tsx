import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "../context/CartContext";

export default function CartDrawer() {
  const {
    items,
    totalPrice,
    isDrawerOpen,
    closeDrawer,
    updateQty,
    removeItem,
    openCheckout,
  } = useCart();

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          className="fixed inset-0 z-[85] flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-maroon-dark/60 backdrop-blur-sm"
            onClick={closeDrawer}
          />

          <motion.div
            className="relative w-full max-w-sm h-full bg-ivory shadow-2xl flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-blush/40">
              <h3 className="font-display text-xl text-maroon">Your Cart</h3>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="w-8 h-8 rounded-full flex items-center justify-center text-maroon hover:bg-blush/50 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <p className="text-maroon/60 italic text-center mt-10">
                  Your cart is empty — add something handmade and lovely!
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 items-center">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-maroon font-medium text-sm truncate">
                          {item.name}
                        </p>
                        <p className="text-maroon/60 text-xs mb-1">
                          ₹{item.price} each
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, item.qty - 1)}
                            className="w-6 h-6 rounded-full bg-blush/50 text-maroon flex items-center justify-center text-sm hover:bg-blush transition-colors"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            −
                          </button>
                          <span className="text-sm text-maroon font-medium w-5 text-center">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, item.qty + 1)}
                            className="w-6 h-6 rounded-full bg-blush/50 text-maroon flex items-center justify-center text-sm hover:bg-blush transition-colors"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <p className="text-maroon font-semibold text-sm">
                          ₹{item.price * item.qty}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.name} from cart`}
                          className="text-xs text-maroon/50 hover:text-maroon underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-blush/40 px-5 py-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-maroon/70 font-medium">Total</span>
                  <span className="text-maroon text-xl font-semibold">
                    ₹{totalPrice}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openCheckout}
                  className="w-full px-6 py-3 rounded-full bg-maroon text-cream font-medium shadow-lg hover:bg-maroon-dark transition-colors"
                >
                  Proceed to Pay
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
