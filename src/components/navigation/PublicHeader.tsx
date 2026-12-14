import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, Globe, LogOut, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { OriginArcLogo } from '@/components/common';
import { SearchModal } from '@/components/modals';
import { BRANDS_DROPDOWN_ITEMS, PUBLIC_PRIMARY_NAV, ROUTES } from '@/constants';
import { useAuth, useCart, useCurrency } from '@/hooks';
import type { CurrencyCode } from '@/types';
import { cn } from '@/utils';
import { MobileDrawer } from './MobileDrawer';

export function PublicHeader() {
  const { user, profile, signOut } = useAuth();
  const { totalItems, openDrawer } = useCart();
  const { currency, options, setCurrency } = useCurrency();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isBrandsOpen, setIsBrandsOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileBrandsExpanded, setIsMobileBrandsExpanded] = useState(false);

  const brandsMenuRef = useRef<HTMLLIElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const brandsDropdownId = useId();
  const accountDropdownId = useId();
  const currencySelectId = useId();

  useEffect(() => {
    if (!isBrandsOpen && !isAccountOpen) return;

    function handleOutsideClick(event: MouseEvent) {
      if (brandsMenuRef.current && !brandsMenuRef.current.contains(event.target as Node)) {
        setIsBrandsOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsBrandsOpen(false);
        setIsAccountOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isAccountOpen, isBrandsOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-stone-border bg-alabaster/95 backdrop-blur-sm">
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>

        <div className="border-b border-stone-border/70 bg-sand/60 px-4 py-1.5 text-center">
          <p className="font-sans text-[0.6875rem] uppercase tracking-[0.18em] text-forest">
            Curated Circular, Organic &amp; Agricultural-Waste Fashion
          </p>
        </div>

        <div className="mx-auto flex min-h-[4.5rem] max-w-editorial items-center justify-between gap-2 px-4 py-1 sm:min-h-[4.75rem] sm:gap-4 sm:px-8 lg:px-12">
          {/* Left: Mobile trigger + OriginArc wordmark */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="public-mobile-drawer"
              className="inline-flex min-h-[2.5rem] min-w-[2.5rem] shrink-0 items-center justify-center text-forest hover:bg-sand/60 lg:hidden"
            >
              <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
            </button>
            <OriginArcLogo size="md" />
          </div>

          {/* Center: Desktop Primary Navigation with working Brands Dropdown */}
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {PUBLIC_PRIMARY_NAV.map((item) => {
                if (item.label === 'Brands') {
                  return (
                    <li
                      key={item.to}
                      ref={brandsMenuRef}
                      className="relative"
                      onMouseEnter={() => setIsBrandsOpen(true)}
                      onMouseLeave={() => setIsBrandsOpen(false)}
                    >
                      <button
                        type="button"
                        aria-expanded={isBrandsOpen}
                        aria-controls={brandsDropdownId}
                        onClick={() => setIsBrandsOpen((open) => !open)}
                        className={cn(
                          'inline-flex items-center gap-1 py-2 font-sans text-xs font-medium uppercase tracking-wideLabel transition-colors duration-200',
                          isBrandsOpen ? 'text-forest' : 'text-stone-muted hover:text-forest',
                        )}
                      >
                        <span>Brands</span>
                        <ChevronDown
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-200',
                            isBrandsOpen && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>

                      {isBrandsOpen && (
                        <div
                          id={brandsDropdownId}
                          className="absolute left-0 top-full z-40 w-72 border border-stone-border bg-alabaster p-2 shadow-lg"
                        >
                          <ul className="divide-y divide-stone-border/60">
                            {BRANDS_DROPDOWN_ITEMS.map((subItem) => (
                              <li key={subItem.to}>
                                <Link
                                  to={subItem.to}
                                  onClick={() => setIsBrandsOpen(false)}
                                  className="block px-3.5 py-3 transition-colors hover:bg-sand/60"
                                >
                                  <span className="block font-serif text-lg font-medium text-forest">
                                    {subItem.label}
                                  </span>
                                  {subItem.description && (
                                    <span className="mt-0.5 block font-sans text-[0.7rem] text-stone-muted">
                                      {subItem.description}
                                    </span>
                                  )}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  );
                }

                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'relative py-2 font-sans text-xs font-medium uppercase tracking-wideLabel transition-colors duration-200',
                          isActive
                            ? 'text-forest after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-terracotta'
                            : 'text-stone-muted hover:text-forest',
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right: Search, Currency/Region, Account, Shopping Bag */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search OriginArc catalog"
              className="inline-flex min-h-[2.5rem] min-w-[2.5rem] shrink-0 items-center justify-center text-forest transition-colors hover:bg-sand/60"
            >
              <Search className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
            </button>

            <div className="hidden shrink-0 items-center border border-stone-border/80 bg-surface px-2 sm:inline-flex">
              <Globe className="h-3.5 w-3.5 shrink-0 text-stone-muted" aria-hidden="true" />
              <label htmlFor={currencySelectId} className="sr-only">
                Currency and region
              </label>
              <select
                id={currencySelectId}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="min-h-[2.25rem] bg-transparent pl-1.5 pr-1 font-sans text-[0.6875rem] font-medium uppercase tracking-wideLabel text-forest focus:outline-none"
              >
                {options.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.code} ({opt.symbol})
                  </option>
                ))}
              </select>
            </div>

            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={isAccountOpen}
                aria-controls={accountDropdownId}
                aria-label={user ? 'Open customer account menu' : 'Open sign in or sign up menu'}
                onClick={() => setIsAccountOpen((open) => !open)}
                className="inline-flex min-h-[2.5rem] min-w-[2.5rem] shrink-0 items-center justify-center text-forest transition-colors hover:bg-sand/60"
              >
                <User className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
              </button>

              {isAccountOpen && (
                <div
                  id={accountDropdownId}
                  className="absolute right-0 top-full z-40 mt-1 w-60 border border-stone-border bg-alabaster p-2 shadow-lg"
                >
                  {user && profile ? (
                    <div className="divide-y divide-stone-border/70">
                      <div className="px-3 py-2.5">
                        <p className="truncate font-serif text-base font-medium text-forest">
                          {profile.fullName || 'OriginArc Member'}
                        </p>
                        <p className="truncate font-sans text-[0.7rem] text-stone-muted">
                          {profile.email}
                        </p>
                      </div>
                      <ul className="py-1">
                        {profile.role === 'customer' ? (
                          <>
                            <li>
                              <Link
                                to={ROUTES.customer.account}
                                onClick={() => setIsAccountOpen(false)}
                                className="block px-3 py-2 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:bg-sand/60"
                              >
                                My Account
                              </Link>
                            </li>
                            <li>
                              <Link
                                to={ROUTES.customer.orders}
                                onClick={() => setIsAccountOpen(false)}
                                className="block px-3 py-2 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:bg-sand/60"
                              >
                                My Orders
                              </Link>
                            </li>
                          </>
                        ) : (
                          <li>
                            <Link
                              to={
                                profile.role === 'admin'
                                  ? ROUTES.admin.dashboard
                                  : ROUTES.brand.dashboard
                              }
                              onClick={() => setIsAccountOpen(false)}
                              className="block px-3 py-2 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:bg-sand/60"
                            >
                              {profile.role === 'admin' ? 'Admin Portal' : 'Brand Portal'}
                            </Link>
                          </li>
                        )}
                      </ul>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsAccountOpen(false);
                            void signOut();
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left font-sans text-xs font-medium uppercase tracking-wideLabel text-stone-muted hover:bg-sand/60 hover:text-status-danger"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-stone-border/60">
                      <li>
                        <Link
                          to={ROUTES.auth.login}
                          onClick={() => setIsAccountOpen(false)}
                          className="block px-3.5 py-2.5 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:bg-sand/60"
                        >
                          Login
                        </Link>
                      </li>
                      <li>
                        <Link
                          to={ROUTES.auth.signup}
                          onClick={() => setIsAccountOpen(false)}
                          className="block px-3.5 py-2.5 font-sans text-xs font-medium uppercase tracking-wideLabel text-terracotta hover:bg-sand/60"
                        >
                          Sign Up
                        </Link>
                      </li>
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping bag (${totalItems} items)`}
              className="inline-flex min-h-[2.5rem] shrink-0 items-center gap-1.5 px-2.5 text-forest transition-colors hover:bg-sand/60"
            >
              <ShoppingBag className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
              <span className="font-sans text-xs font-medium tabular-nums">{totalItems}</span>
            </button>
          </div>
        </div>
      </header>

      <MobileDrawer
        id="public-mobile-drawer"
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        title="Navigation"
      >
        <nav aria-label="Mobile navigation" className="space-y-6">
          <ul className="space-y-1">
            {PUBLIC_PRIMARY_NAV.map((item) => {
              if (item.label === 'Brands') {
                return (
                  <li key={item.to}>
                    <button
                      type="button"
                      aria-expanded={isMobileBrandsExpanded}
                      onClick={() => setIsMobileBrandsExpanded((prev) => !prev)}
                      className="flex min-h-[2.75rem] w-full items-center justify-between border-l-2 border-transparent px-3 font-sans text-sm font-medium text-forest hover:bg-sand/40"
                    >
                      <span>Brands</span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 transition-transform',
                          isMobileBrandsExpanded && 'rotate-180',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isMobileBrandsExpanded && (
                      <ul className="mt-1 space-y-1 border-l border-stone-border pl-4">
                        {BRANDS_DROPDOWN_ITEMS.map((subItem) => (
                          <li key={subItem.to}>
                            <Link
                              to={subItem.to}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className="flex min-h-[2.35rem] items-center px-2 font-sans text-xs text-stone-muted hover:text-forest"
                            >
                              {subItem.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              }

              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[2.75rem] items-center border-l-2 px-3 font-sans text-sm font-medium transition-colors',
                        isActive
                          ? 'border-terracotta bg-sand/60 text-forest'
                          : 'border-transparent text-stone-muted hover:bg-sand/40 hover:text-forest',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-stone-border pt-5 space-y-4">
            <div>
              <label
                htmlFor="mobile-currency-select"
                className="block font-sans text-[0.6875rem] font-medium uppercase tracking-wideLabel text-stone-muted"
              >
                Currency / Region
              </label>
              <select
                id="mobile-currency-select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 min-h-[2.5rem] w-full border border-stone-border bg-surface px-3 font-sans text-xs text-forest"
              >
                {options.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} — {opt.region}
                  </option>
                ))}
              </select>
            </div>

            {user && profile ? (
              <div className="space-y-2">
                <Link
                  to={
                    profile.role === 'admin'
                      ? ROUTES.admin.dashboard
                      : profile.role === 'brand'
                        ? ROUTES.brand.dashboard
                        : ROUTES.customer.account
                  }
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[2.75rem] w-full items-center justify-center border border-forest bg-forest px-4 font-sans text-xs font-medium uppercase tracking-wideLabel text-alabaster"
                >
                  {profile.role === 'customer' ? 'My Account' : 'Open Portal'}
                </Link>
                {profile.role === 'customer' && (
                  <Link
                    to={ROUTES.customer.orders}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-[2.75rem] w-full items-center justify-center border border-forest/30 px-4 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
                  >
                    My Orders
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    void signOut();
                  }}
                  className="flex min-h-[2.75rem] w-full items-center justify-center border border-stone-border px-4 font-sans text-xs font-medium uppercase tracking-wideLabel text-stone-muted"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to={ROUTES.auth.login}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[2.75rem] items-center justify-center border border-forest bg-forest px-3 font-sans text-xs font-medium uppercase tracking-wideLabel text-alabaster"
                >
                  Login
                </Link>
                <Link
                  to={ROUTES.auth.signup}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[2.75rem] items-center justify-center border border-forest/30 px-3 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </nav>
      </MobileDrawer>

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
