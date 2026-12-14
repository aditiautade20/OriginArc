import categoryAccessoriesImg from '@/assets/banners/category-accessories.jpg';
import categoryActivewearImg from '@/assets/banners/category-activewear.jpg';
import categoryArtisanalImg from '@/assets/banners/category-artisanal.jpg';
import categoryLoungeImg from '@/assets/banners/category-lounge.jpg';
import heroEditorialImg from '@/assets/banners/hero-editorial.jpg';
import brandBananaLabsImg from '@/assets/brands/brand-banana-labs.jpg';
import brandCalidaImg from '@/assets/brands/brand-calida.jpg';
import brandWelliciousImg from '@/assets/brands/brand-wellicious.jpg';
import stage1Img from '@/assets/materials/stage-1-byproducts.jpg';
import stage2Img from '@/assets/materials/stage-2-extraction.jpg';
import stage3Img from '@/assets/materials/stage-3-transformation.jpg';
import stage4Img from '@/assets/materials/stage-4-garment.jpg';
import product1Img from '@/assets/products/product-1-wrap-jacket.jpg';
import product2Img from '@/assets/products/product-2-midi-dress.jpg';
import product3Img from '@/assets/products/product-3-yoga-set.jpg';
import product4Img from '@/assets/products/product-4-lounge-set.jpg';
import product5Img from '@/assets/products/product-5-woven-bag.jpg';
import product6Img from '@/assets/products/product-6-overshirt.jpg';
import product7Img from '@/assets/products/product-7-active-set.jpg';
import product8Img from '@/assets/products/product-8-linen-robe.jpg';
import type {
  MainCategory,
  PartnerBrand,
  ProductCategory,
  SampleProduct,
  StoreCategory,
} from '@/types';

export const MAIN_CATEGORIES: MainCategory[] = ['All', 'Women', 'Men', 'Unisex'];

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'T-Shirts',
  'Shirts',
  'Tops',
  'Dresses',
  'Trousers & Pants',
  'Jeans',
  'Skirts',
  'Shorts',
  'Jackets',
  'Activewear',
  'Lounge & Sleepwear',
  'Accessories',
  'Bags',
];

export const PRODUCT_CATEGORY_GROUPS: Array<{
  label: string;
  items: ProductCategory[];
}> = [
  {
    label: 'Tops & Silhouettes',
    items: ['T-Shirts', 'Shirts', 'Tops', 'Dresses'],
  },
  {
    label: 'Bottoms',
    items: ['Trousers & Pants', 'Jeans', 'Skirts', 'Shorts'],
  },
  {
    label: 'Outerwear & Movement',
    items: ['Jackets', 'Activewear', 'Lounge & Sleepwear'],
  },
  {
    label: 'Accessories',
    items: ['Accessories', 'Bags'],
  },
];

export const HERO_MEDIA = {
  image: heroEditorialImg,
  imageAlt:
    'Model standing in warm morning sunlight wearing an undyed sand-toned organic cotton and hemp tailored overshirt and relaxed trousers against a limewashed wall.',
};

export interface PlatformStandard {
  name: string;
  scopeNote: string;
}

/**
 * Platform verification benchmarks evaluated during brand and product onboarding.
 * Presented as standards OriginArc reviews against — not a blanket claim across all items.
 */
export const PLATFORM_STANDARDS: PlatformStandard[] = [
  {
    name: 'Cradle to Cradle Certified',
    scopeNote: 'Reviewed where circular product certification is verified',
  },
  {
    name: 'GOTS Organic',
    scopeNote: 'Evaluated for certified organic fiber processing',
  },
  {
    name: 'OEKO-TEX',
    scopeNote: 'Referenced for harmful-substance textile testing',
  },
  {
    name: 'Zero Microplastics',
    scopeNote: 'Prioritizing natural, bio-based, and non-shedding fibers',
  },
  {
    name: 'Traceable Supply Chains',
    scopeNote: 'Documenting farm-to-atelier provenance disclosures',
  },
];

export const STORE_CATEGORIES: StoreCategory[] = [
  {
    slug: 'artisanal-wear',
    name: 'Contemporary & Artisanal Wear',
    description:
      'Hand-block printed, handloom, and small-batch silhouettes rooted in heritage craft.',
    image: categoryArtisanalImg,
    imageAlt:
      'Model wearing a structured warm ochre handwoven organic cotton jacket and deep forest trousers in a sunlit courtyard.',
  },
  {
    slug: 'circular-activewear',
    name: 'Circular Yoga & Activewear',
    description:
      'Breathable organic cotton movement pieces engineered without synthetic microfibers.',
    image: categoryActivewearImg,
    imageAlt:
      'Model practicing a seated stretch in ribbed organic cotton activewear in earthy sage and sand tones.',
  },
  {
    slug: 'lounge-sleepwear',
    name: 'Biodegradable Lounge & Sleepwear',
    description:
      'Skin-gentle TENCEL, SeaCell, and natural beechwood knits designed for lasting comfort.',
    image: categoryLoungeImg,
    imageAlt:
      'Relaxed cream TENCEL and organic cotton waffle loungewear set photographed in soft morning light.',
  },
  {
    slug: 'agri-waste-accessories',
    name: 'Agri-Waste Accessories',
    description:
      'Minimalist carryalls and textile accents shaped from pineapple leaf and banana stem fibres.',
    image: categoryAccessoriesImg,
    imageAlt:
      'Sculptural tan Piñatex pineapple-leaf tote bag and woven banana-fibre pouch resting on travertine stone.',
  },
];

export const PARTNER_BRANDS: PartnerBrand[] = [
  {
    slug: 'banana-labs',
    name: 'BANANA labs',
    wordmarkStyle: 'sans-tracked',
    originCountry: 'India',
    originNote: 'Verified origin: India',
    shortDescription:
      'An Indian sustainable fashion label modernizing traditional hand-block printing and artisanal craftsmanship through mindful, low-waste design.',
    story:
      'BANANA labs bridges regional Indian textile traditions with contemporary architectural silhouettes, partnering with artisan communities to keep hand-block printing and natural dye craft alive within low-waste production cycles.',
    philosophy:
      'Honoring slow craft, thoughtful pattern efficiency, and natural plant-derived materials without compromising modern utility.',
    materialsAndCraft:
      'Works with natural organic cottons, artisanal hand-block carving, botanical dye baths, and small-batch studio cutting designed to minimize textile offcuts.',
    sustainabilityNote:
      'Focuses on conscious small-batch production and natural materials; specific product-level certifications are documented per garment once live catalog data is verified.',
    highlights: [
      'Indian craft heritage.',
      'Contemporary design.',
      'Conscious production.',
      'Natural materials.',
    ],
    heroImage: brandBananaLabsImg,
    heroImageAlt:
      'Close-up editorial detail of heavy unbleached woven cotton canvas carryall with natural tan trim in warm studio light.',
  },
  {
    slug: 'calida',
    name: 'CALIDA',
    wordmarkStyle: 'serif',
    originCountry: 'Switzerland',
    originNote: 'Verified origin: Switzerland (Est. 1941)',
    shortDescription:
      'A Swiss apparel brand with a heritage dating back to 1941, focusing on quality, comfort and durable design.',
    story:
      'Founded in Switzerland in 1941, CALIDA brings over eight decades of textile engineering to everyday essentials, prioritizing skin comfort, enduring stitch construction, and thoughtfully selected cellulose and natural fibres.',
    philosophy:
      'True sustainability starts with garments built to be worn, washed, and loved for years rather than replaced each season.',
    materialsAndCraft:
      'Known for fine natural fibres as well as TENCEL and SeaCell collections where applicable, engineered for breathability, drape, and long-term durability.',
    sustainabilityNote:
      'Features TENCEL and SeaCell collections where applicable; individual collection credentials are displayed per verified product listing.',
    highlights: [
      'Swiss heritage.',
      'Natural fibres.',
      'TENCEL and SeaCell collections where applicable.',
      'Longevity and quality.',
    ],
    heroImage: brandCalidaImg,
    heroImageAlt:
      'Natural-light portrait featuring tailored sand-toned breathable natural fibre shirting and trousers against sunlit draped linen.',
  },
  {
    slug: 'wellicious',
    name: 'Wellicious',
    wordmarkStyle: 'italic',
    originCountry: 'Origin verification in progress',
    originNote: 'Founded by Heike Petersen Cunza · Origin dossier pending full verification',
    shortDescription:
      'A sustainable activewear brand founded by Heike Petersen Cunza, focusing on circular design and biodegradable material innovation.',
    story:
      'Founded by Heike Petersen Cunza, Wellicious reimagines yoga and studio apparel by moving away from petroleum-based synthetics toward circular, organic-cotton constructions designed with material recovery in mind.',
    philosophy:
      'Movement apparel should support both the wearer and biological cycles — free from persistent synthetic microplastics.',
    materialsAndCraft:
      'Focuses on organic cotton movement textiles, circular seam and trim selection, and Cradle to Cradle certification where verified across specific styles.',
    sustainabilityNote:
      'Evaluated for Cradle to Cradle certification where verified and biodegradable material innovation under specific composting conditions.',
    highlights: [
      'Organic cotton.',
      'Circular activewear.',
      'Cradle to Cradle certification where verified.',
      'Biodegradable material innovation.',
    ],
    heroImage: brandWelliciousImg,
    heroImageAlt:
      'Two practitioners seated in calm studio meditation wearing soft earth-toned organic cotton activewear against a warm neutral backdrop.',
  },
];

export interface WasteStage {
  stepNumber: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
}

export const WASTE_TO_WARDROBE_STAGES: WasteStage[] = [
  {
    stepNumber: '01',
    title: 'Agricultural By-products',
    summary: 'Banana stems and pineapple leaves.',
    image: stage1Img,
    imageAlt:
      'Harvested banana pseudostem stalks and pineapple leaf crowns arranged on burlap in natural sunlight.',
  },
  {
    stepNumber: '02',
    title: 'Natural Fibre Extraction',
    summary: 'Recovering useful fibres from agricultural residues.',
    image: stage2Img,
    imageAlt:
      'Freshly extracted raw cream banana and pineapple bast fibres combed and drying in sunlight.',
  },
  {
    stepNumber: '03',
    title: 'Textile Transformation',
    summary: 'Processing fibres into yarns and fabrics.',
    image: stage3Img,
    imageAlt:
      'Traditional wooden handloom weaving undyed organic cotton and banana-fibre yarn into cloth.',
  },
  {
    stepNumber: '04',
    title: 'Conscious Fashion',
    summary: 'Turning innovative materials into wearable products.',
    image: stage4Img,
    imageAlt:
      'Tailored undyed natural-fibre garment cuff with hand-stitched wooden button resting on linen.',
  },
];

/**
 * Clearly marked illustrative demo catalog entries for Step 2 layout & filtering.
 * Numeric INR values (`priceInr`) are stored unformatted for future database integration.
 * Not official live products, prices, or certifications for BANANA labs, CALIDA, or Wellicious.
 */
export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: 'demo-01',
    slug: 'demo-block-print-wrap-jacket',
    title: 'Hand-Block Botanical Wrap Jacket (Demo Sample)',
    brandSlug: 'banana-labs',
    brandName: 'BANANA labs',
    categorySlug: 'artisanal-wear',
    categoryName: 'Contemporary & Artisanal Wear',
    mainCategory: 'Women',
    productCategory: 'Jackets',
    priceInr: 4499,
    sizes: ['XS', 'S', 'M', 'L'],
    circularityTag: 'Natural Dye · Low-Waste',
    materialSummary: 'Illustrative sample · Organic cotton & natural earth pigment',
    provenanceNote:
      'Demo placeholder item illustrating artisanal hand-block styling prior to live brand catalog onboarding.',
    isDemoData: true,
    createdAtOrder: 8,
    image: product1Img,
    imageAlt: 'Illustrative sample terracotta and cream hand-block printed organic cotton wrap jacket.',
    gallery: [
      {
        src: product1Img,
        alt: 'Front editorial look of terracotta and cream hand-block printed organic cotton wrap jacket.',
      },
      {
        src: stage3Img,
        alt: 'Traditional handloom textile weave detail for natural-fibre construction.',
      },
      {
        src: stage4Img,
        alt: 'Tailored cuff and wooden button craftsmanship detail.',
      },
    ],
  },
  {
    id: 'demo-02',
    slug: 'demo-banana-linen-midi-dress',
    title: 'Oat Sand Handloom Midi Dress (Demo Sample)',
    brandSlug: 'banana-labs',
    brandName: 'BANANA labs',
    categorySlug: 'artisanal-wear',
    categoryName: 'Contemporary & Artisanal Wear',
    mainCategory: 'Women',
    productCategory: 'Dresses',
    priceInr: 5999,
    sizes: ['XS', 'S', 'M', 'L'],
    circularityTag: 'Agri-Fibre Blend',
    materialSummary: 'Illustrative sample · Handloom linen & banana stem fibre blend',
    provenanceNote:
      'Demo placeholder item demonstrating architectural silhouette and natural fibre texture.',
    isDemoData: true,
    createdAtOrder: 7,
    image: product2Img,
    imageAlt: 'Illustrative sample oat sand linen and banana-fibre midi dress in sunlight.',
    gallery: [
      {
        src: product2Img,
        alt: 'Full-length sunlight editorial view of oat sand handloom midi dress.',
      },
      {
        src: stage2Img,
        alt: 'Extracted raw golden-cream banana bast fibre strands.',
      },
    ],
  },
  {
    id: 'demo-03',
    slug: 'demo-forest-circular-yoga-set',
    title: 'Deep Forest Circular Practice Set (Demo Sample)',
    brandSlug: 'wellicious',
    brandName: 'Wellicious',
    categorySlug: 'circular-activewear',
    categoryName: 'Circular Yoga & Activewear',
    mainCategory: 'Women',
    productCategory: 'Activewear',
    priceInr: 3499,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    circularityTag: 'Zero Microplastics',
    materialSummary: 'Illustrative sample · Organic cotton circular activewear knit',
    provenanceNote:
      'Demo placeholder item illustrating plastic-free circular activewear styling.',
    isDemoData: true,
    createdAtOrder: 6,
    image: product3Img,
    imageAlt: 'Illustrative sample deep forest organic cotton yoga wrap top and leggings.',
    gallery: [
      {
        src: product3Img,
        alt: 'Studio lookbook view of deep forest organic cotton yoga wrap top and leggings.',
      },
      {
        src: categoryActivewearImg,
        alt: 'Secondary movement framing in organic ribbed cotton activewear.',
      },
    ],
  },
  {
    id: 'demo-04',
    slug: 'demo-ribbed-tencel-lounge-set',
    title: 'Alabaster Ribbed Lounge Set (Demo Sample)',
    brandSlug: 'calida',
    brandName: 'CALIDA',
    categorySlug: 'lounge-sleepwear',
    categoryName: 'Biodegradable Lounge & Sleepwear',
    mainCategory: 'Unisex',
    productCategory: 'Lounge & Sleepwear',
    priceInr: 2999,
    sizes: ['XS', 'S', 'M', 'L'],
    circularityTag: 'TENCEL Fibre',
    materialSummary: 'Illustrative sample · TENCEL lyocell & natural beechwood knit',
    provenanceNote:
      'Demo placeholder item representing durable loungewear and sleepwear categories.',
    isDemoData: true,
    createdAtOrder: 5,
    image: product4Img,
    imageAlt: 'Illustrative sample cream TENCEL ribbed lounge cardigan and wide-leg trousers.',
    gallery: [
      {
        src: product4Img,
        alt: 'Morning window light editorial view of cream ribbed TENCEL lounge set.',
      },
      {
        src: categoryLoungeImg,
        alt: 'Relaxed loungewear drape study in natural cream cotton and TENCEL.',
      },
    ],
  },
  {
    id: 'demo-05',
    slug: 'demo-woven-agri-fibre-tote',
    title: 'Hand-Woven Bast & Banana Fibre Bag (Demo Sample)',
    brandSlug: 'banana-labs',
    brandName: 'BANANA labs',
    categorySlug: 'agri-waste-accessories',
    categoryName: 'Agri-Waste Accessories',
    mainCategory: 'Unisex',
    productCategory: 'Bags',
    priceInr: 1499,
    sizes: ['One Size'],
    circularityTag: 'Agri-Waste Carryall',
    materialSummary: 'Illustrative sample · Hand-knotted plant bast & agricultural fibre',
    provenanceNote:
      'Demo placeholder item showcasing agricultural-waste accessory craftsmanship.',
    isDemoData: true,
    createdAtOrder: 4,
    image: product5Img,
    imageAlt: 'Illustrative sample hand-woven natural plant-fibre carryall bags.',
    gallery: [
      {
        src: product5Img,
        alt: 'Hand-knotted natural plant-fibre carryall bags displayed in warm light.',
      },
      {
        src: categoryAccessoriesImg,
        alt: 'Structured tan agri-waste accessories study on travertine stone.',
      },
    ],
  },
  {
    id: 'demo-06',
    slug: 'demo-undyed-cotton-hemp-overshirt',
    title: 'Undyed Bast & Hemp Mandarin Tunic (Demo Sample)',
    brandSlug: 'calida',
    brandName: 'CALIDA',
    categorySlug: 'artisanal-wear',
    categoryName: 'Contemporary & Artisanal Wear',
    mainCategory: 'Men',
    productCategory: 'Shirts',
    priceInr: 2499,
    sizes: ['S', 'M', 'L', 'XL'],
    circularityTag: 'Undyed Natural Fibre',
    materialSummary: 'Illustrative sample · Unbleached linen & organic cotton weave',
    provenanceNote:
      'Demo placeholder item illustrating unbleached low-impact everyday tailoring.',
    isDemoData: true,
    createdAtOrder: 3,
    image: product6Img,
    imageAlt: 'Illustrative sample undyed natural linen mandarin-collar shirt on wooden hanger.',
    gallery: [
      {
        src: product6Img,
        alt: 'Undyed natural linen mandarin-collar shirt suspended on wooden hanger and branch.',
      },
      {
        src: stage4Img,
        alt: 'Close-up tailoring detail of undyed organic fabric cuff and wooden button.',
      },
    ],
  },
  {
    id: 'demo-07',
    slug: 'demo-sand-organic-studio-set',
    title: 'Warm Sand Organic Studio Set (Demo Sample)',
    brandSlug: 'wellicious',
    brandName: 'Wellicious',
    categorySlug: 'circular-activewear',
    categoryName: 'Circular Yoga & Activewear',
    mainCategory: 'Women',
    productCategory: 'Activewear',
    priceInr: 2799,
    sizes: ['XS', 'S', 'M', 'L'],
    circularityTag: 'Biodegradable Focus',
    materialSummary: 'Illustrative sample · Matte organic cotton jersey movement set',
    provenanceNote:
      'Demo placeholder item demonstrating studio movement silhouettes.',
    isDemoData: true,
    createdAtOrder: 2,
    image: product7Img,
    imageAlt: 'Illustrative sample warm sand organic cotton studio crop top and leggings.',
    gallery: [
      {
        src: product7Img,
        alt: 'Seated studio editorial view of warm sand organic cotton activewear set.',
      },
      {
        src: brandWelliciousImg,
        alt: 'Minimal earth-toned movement apparel duo in calm natural light.',
      },
    ],
  },
  {
    id: 'demo-08',
    slug: 'demo-sun-dried-linen-home-dress',
    title: 'Sun-Dried Raw Linen Home Dress (Demo Sample)',
    brandSlug: 'calida',
    brandName: 'CALIDA',
    categorySlug: 'lounge-sleepwear',
    categoryName: 'Biodegradable Lounge & Sleepwear',
    mainCategory: 'Women',
    productCategory: 'Lounge & Sleepwear',
    priceInr: 1999,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    circularityTag: 'Mono-Cellulose',
    materialSummary: 'Illustrative sample · Pure unbleached flax linen weave',
    provenanceNote:
      'Demo placeholder item illustrating tactile sleepwear and homewear essentials.',
    isDemoData: true,
    createdAtOrder: 1,
    image: product8Img,
    imageAlt: 'Illustrative sample raw linen relaxed home dress beside sun-dried cotton sheets.',
    gallery: [
      {
        src: product8Img,
        alt: 'Relaxed raw linen home dress photographed beside sun-dried linen sheets and woven basket.',
      },
      {
        src: categoryLoungeImg,
        alt: 'Soft morning window light loungewear detail.',
      },
    ],
  },
];
