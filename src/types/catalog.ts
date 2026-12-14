import type { StockStatus } from './brandPortal';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'CHF';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
  region: string;
  locale: string;
  rateFromInr: number;
}

export type CategorySlug =
  | 'artisanal-wear'
  | 'circular-activewear'
  | 'lounge-sleepwear'
  | 'agri-waste-accessories';

export type MainCategory = 'All' | 'Women' | 'Men' | 'Unisex';

export type ProductCategory =
  | 'T-Shirts'
  | 'Shirts'
  | 'Tops'
  | 'Dresses'
  | 'Trousers & Pants'
  | 'Jeans'
  | 'Skirts'
  | 'Shorts'
  | 'Jackets'
  | 'Activewear'
  | 'Lounge & Sleepwear'
  | 'Accessories'
  | 'Bags';

export type BrandSlug = 'banana-labs' | 'calida' | 'wellicious';

export interface StoreCategory {
  slug: CategorySlug;
  name: string;
  description: string;
  image: string;
  imageAlt: string;
}

export interface PartnerBrand {
  slug: BrandSlug;
  name: string;
  wordmarkStyle: 'serif' | 'sans-tracked' | 'italic';
  originCountry: string;
  originNote: string;
  shortDescription: string;
  story: string;
  philosophy: string;
  materialsAndCraft: string;
  sustainabilityNote: string;
  highlights: string[];
  heroImage: string;
  heroImageAlt: string;
}

export interface ProductGalleryImage {
  src: string;
  alt: string;
}

export interface SampleProduct {
  id: string;
  slug: string;
  title: string;
  brandSlug: BrandSlug | (string & {});
  brandName: string;
  categorySlug: CategorySlug;
  categoryName: string;
  mainCategory: Exclude<MainCategory, 'All'>;
  productCategory: ProductCategory;
  /** Numeric price in Indian Rupees (INR), stored unformatted for database compatibility */
  priceInr: number;
  originalPriceInr?: number | null;
  taxInfo?: string | null;
  sku?: string;
  sizes: string[];
  colorOptions?: string[];
  circularityTag: string;
  materialSummary: string;
  provenanceNote: string;
  detailedDescription?: string;
  careInstructions?: string | null;
  countryOfOrigin?: string | null;
  sustainableMaterials?: string | null;
  endOfLifeInstructions?: string | null;
  dispatchTime?: string | null;
  shippingInfo?: string | null;
  stockQuantity?: number;
  stockStatus?: StockStatus;
  isDemoData: boolean;
  isLiveCatalog?: boolean;
  createdAtOrder: number;
  image: string;
  imageAlt: string;
  gallery: ProductGalleryImage[];
}

export interface CartItem {
  product: SampleProduct;
  size: string;
  quantity: number;
}
