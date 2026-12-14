import { useId } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { Button, ButtonLink, EditorialImage } from '@/components/common';
import { ROUTES } from '@/constants';
import { useCart, useCurrency, useDialog } from '@/hooks';

/**
 * Right-side slide-over Shopping Bag drawer backed by native <dialog>.
 * Uses temporary frontend CartContext state with INR (₹) pricing.
 */
export function CartDrawer() {
  const titleId = useId();
  const {
    items,
    totalItems,
    subtotalInr,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { formatPrice } = useCurrency();
  const { dialogRef, handleCancel, handleBackdropClick } = useDialog(
    isDrawerOpen,
    closeDrawer,
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className="oa-dialog fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(28rem,94dvw)] max-w-none border-l border-stone-border bg-alabaster p-0 text-forest shadow-2xl"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-stone-border bg-surface px-6 py-5">
          <div>
            <h2 id={titleId} className="font-serif text-2xl font-medium text-forest">
              Shopping Bag ({totalItems})
            </h2>
            <p className="mt-0.5 font-sans text-xs text-stone-muted">
              Temporary frontend bag preview — checkout connects in a later step.
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center text-forest hover:bg-sand/60"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">
          {items.length === 0 ? (
            <div className="border border-stone-border bg-surface p-8 text-center">
              <p className="font-serif text-xl text-forest">Your bag is empty.</p>
              <p className="mt-2 font-sans text-xs leading-relaxed text-stone-muted">
                Explore The Conscious Edit or browse Shop All to preview circular pieces in your
                shopping bag.
              </p>
              <div className="mt-6">
                <ButtonLink to={ROUTES.public.shop} variant="primary" onClick={closeDrawer}>
                  Browse Catalog
                </ButtonLink>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-stone-border">
              {items.map((entry) => (
                <li
                  key={`${entry.product.id}-${entry.size}`}
                  className="flex gap-4 py-5 first:pt-0"
                >
                  <div className="h-24 w-20 shrink-0 overflow-hidden border border-stone-border">
                    <EditorialImage
                      src={entry.product.image}
                      alt={entry.product.imageAlt}
                      fallbackLabel={entry.product.brandName}
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-sans text-[0.65rem] font-medium uppercase tracking-editorial text-terracotta">
                          {entry.product.brandName}
                        </p>
                        <p className="font-serif text-lg leading-snug text-forest">
                          {entry.product.title}
                        </p>
                        <p className="mt-0.5 font-sans text-xs text-stone-muted">
                          Size: {entry.size}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(entry.product.id, entry.size)}
                        aria-label={`Remove ${entry.product.title}`}
                        className="p-1.5 text-stone-muted hover:text-status-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-stone-border bg-surface">
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.product.id, entry.size, -1)}
                          aria-label={`Decrease quantity of ${entry.product.title}`}
                          className="inline-flex min-h-[2rem] min-w-[2rem] items-center justify-center text-forest hover:bg-sand/60"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="px-3 font-sans text-xs font-medium tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.product.id, entry.size, 1)}
                          aria-label={`Increase quantity of ${entry.product.title}`}
                          className="inline-flex min-h-[2rem] min-w-[2rem] items-center justify-center text-forest hover:bg-sand/60"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="font-sans text-sm font-medium text-forest tabular-nums">
                        {formatPrice(entry.product.priceInr * entry.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-4 border-t border-stone-border bg-surface px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-sans uppercase tracking-wideLabel text-stone-muted">
                Estimated Subtotal
              </span>
              <span className="font-sans text-lg font-medium text-forest tabular-nums">
                {formatPrice(subtotalInr)}
              </span>
            </div>
            <p className="font-sans text-xs leading-relaxed text-stone-muted">
              Checkout and payment integration are excluded from Step 2 and will be enabled in a
              subsequent step.
            </p>
            <div className="flex gap-3">
              <Button type="button" variant="secondary" className="flex-1" onClick={clearCart}>
                Clear Bag
              </Button>
              <ButtonLink to={ROUTES.public.shop} variant="primary" className="flex-1" onClick={closeDrawer}>
                Continue Browsing
              </ButtonLink>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
