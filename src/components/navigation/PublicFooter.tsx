import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { OriginArcLogo } from '@/components/common';
import { NewsletterForm } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { BRAND_IDENTITY, PUBLIC_FOOTER_GROUPS } from '@/constants';

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-stone-border bg-sand/55 text-forest">
      <PageContainer className="py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Brand Mission */}
          <div className="lg:col-span-4">
            <OriginArcLogo size="lg" subtitle="Circular Fashion Marketplace" />
            <p className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-stone-muted">
              {BRAND_IDENTITY.mission}
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:text-terracotta"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:text-terracotta"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://www.pinterest.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:text-terracotta"
              >
                <span>Pinterest</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-4">
            {PUBLIC_FOOTER_GROUPS.map((group) => (
              <div key={group.heading}>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                  {group.heading}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {group.items.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="font-sans text-sm text-stone-muted transition-colors hover:text-forest"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Footer Newsletter Signup */}
          <div className="lg:col-span-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
              Editorial Dispatch
            </h2>
            <p className="mt-3 font-sans text-xs leading-relaxed text-stone-muted">
              Receive notes on verified circular collections, material research, and partner
              releases.
            </p>
            <div className="mt-4">
              <NewsletterForm variant="footer" />
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-stone-border pt-6 text-xs text-stone-muted sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {currentYear} OriginArc. Curated circular &amp; agricultural-waste fashion.</p>
          <p>Sample catalog preview · Direct checkout &amp; live partner feeds coming next.</p>
        </div>
      </PageContainer>
    </footer>
  );
}
