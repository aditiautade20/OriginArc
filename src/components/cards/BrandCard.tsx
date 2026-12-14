import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, EditorialImage } from '@/components/common';
import type { PartnerBrand } from '@/types';

export interface BrandCardProps {
  brand: PartnerBrand;
}

export function BrandCard({ brand }: BrandCardProps) {
  return (
    <article className="group flex flex-col border border-stone-border bg-surface transition-colors duration-300 hover:border-forest/50">
      <div className="aspect-[3/4] overflow-hidden bg-sand/40">
        <EditorialImage
          src={brand.heroImage}
          alt={brand.heroImageAlt}
          fallbackLabel={brand.name}
          imgClassName="transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              {brand.originCountry}
            </span>
            <Badge tone="sand">Founding Maker</Badge>
          </div>

          <h2 className="mt-3 font-serif text-3xl font-medium text-forest">{brand.name}</h2>
          <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
            {brand.shortDescription}
          </p>
          <p className="mt-3 border-l-2 border-terracotta/50 pl-3 font-sans text-xs italic leading-relaxed text-stone-muted">
            {brand.philosophy}
          </p>
        </div>

        <div className="mt-6 border-t border-stone-border pt-4">
          <Link
            to={`/brands/${brand.slug}`}
            className="inline-flex items-center gap-2 font-sans text-xs font-medium uppercase tracking-editorial text-forest transition-colors hover:text-terracotta"
          >
            Discover Brand
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
