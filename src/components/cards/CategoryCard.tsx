import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EditorialImage } from '@/components/common';
import { ROUTES } from '@/constants';
import type { StoreCategory } from '@/types';

export interface CategoryCardProps {
  category: StoreCategory;
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      to={`${ROUTES.public.shop}?category=${category.slug}`}
      className="group relative flex flex-col overflow-hidden border border-stone-border bg-surface transition-colors duration-300 hover:border-forest/50"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-sand/40">
        <EditorialImage
          src={category.image}
          alt={category.imageAlt}
          fallbackLabel={category.name}
          imgClassName="transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-forest/90 via-forest/45 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-6 text-alabaster">
          <h3 className="font-serif text-2xl font-medium leading-tight text-alabaster sm:text-[1.65rem]">
            {category.name}
          </h3>
          <p className="mt-2 font-sans text-xs leading-relaxed text-alabaster/85">
            {category.description}
          </p>
          <span className="mt-4 inline-flex items-center gap-2 font-sans text-[0.6875rem] font-medium uppercase tracking-editorial text-alabaster underline-offset-4 group-hover:underline">
            Explore Category
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
