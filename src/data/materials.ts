import organicCottonImg from '@/assets/materials/organic-cotton.jpg';
import stage1Img from '@/assets/materials/stage-1-byproducts.jpg';
import stage2Img from '@/assets/materials/stage-2-extraction.jpg';
import stage3Img from '@/assets/materials/stage-3-transformation.jpg';
import stage4Img from '@/assets/materials/stage-4-garment.jpg';

export interface ProcessStage {
  stage: string;
  title: string;
  detail: string;
}

export const BANANA_FIBRE_STAGES: ProcessStage[] = [
  {
    stage: '01',
    title: 'Collection',
    detail: 'Collect post-harvest banana pseudostems.',
  },
  {
    stage: '02',
    title: 'Fibre Extraction',
    detail: 'Separate fibres mechanically.',
  },
  {
    stage: '03',
    title: 'Washing & Drying',
    detail: 'Clean and sun-dry extracted fibres.',
  },
  {
    stage: '04',
    title: 'Fibre Grading',
    detail: 'Sort fibres by quality and length.',
  },
  {
    stage: '05',
    title: 'Yarn Spinning',
    detail: 'Convert fibres into yarn.',
  },
  {
    stage: '06',
    title: 'Handloom Weaving',
    detail: 'Weave yarn into finished textiles.',
  },
];

export const PINATEX_STAGES: ProcessStage[] = [
  {
    stage: '01',
    title: 'Leaf Collection',
    detail: 'Collect discarded pineapple leaves.',
  },
  {
    stage: '02',
    title: 'Fibre Extraction',
    detail: 'Extract fibres from the leaves.',
  },
  {
    stage: '03',
    title: 'Fibre Cleaning',
    detail: 'Clean and process extracted fibres.',
  },
  {
    stage: '04',
    title: 'Fibre Processing',
    detail: 'Convert fibres into a non-woven mesh.',
  },
  {
    stage: '05',
    title: 'Resin Application',
    detail: 'Apply the appropriate finishing layer.',
  },
  {
    stage: '06',
    title: 'Material Finishing',
    detail: 'Complete the material for product manufacturing.',
  },
];

export interface FibreGuideDetail {
  id: string;
  label: string;
  sourcing: string;
  processing: string;
  longevity: string;
  endOfLife: string;
}

export const COTTON_AND_TENCEL_GUIDE: FibreGuideDetail[] = [
  {
    id: 'organic-cotton',
    label: 'Organic Cotton',
    sourcing:
      'Cultivated without synthetic pesticides or genetically modified seeds, relying on crop rotation and soil-health management to support biodiversity.',
    processing:
      'When certified to standards like GOTS, scouring, bleaching, and dyeing restrict heavy metals, aromatic amines, and persistent toxic auxiliaries.',
    longevity:
      'Long-staple combed organic cotton resists pilling and softens with cold washing, extending everyday wear cycles across years.',
    endOfLife:
      'Untreated 100% organic cotton cellulose can break down under active microbial soil or industrial composting conditions, though synthetic sewing threads, elastane blends, metallic trims, or resin finishes slow or prevent clean biodegradation.',
  },
  {
    id: 'tencel-fibres',
    label: 'TENCEL™ Fibres',
    sourcing:
      'Regenerated wood-pulp cellulose (commonly eucalyptus, beech, or spruce) sourced from sustainably managed and certified forestry operations.',
    processing:
      'Produced via a closed-loop lyocell solvent-spinning process where non-toxic organic solvent and process water are recovered and reused at high efficiency.',
    longevity:
      'Smooth fibre cross-section delivers moisture management, cool drape, and strong wet tenacity compared to conventional viscose.',
    endOfLife:
      'Pure lyocell cellulose is inherently bio-based, yet real-world biodegradability is never automatic in every landfill or marine setting—dye chemistry, cross-linking finishes, synthetic blends, and moisture/oxygen conditions all determine end-of-life outcomes.',
  },
];

export const MATERIAL_LAB_MEDIA = {
  stage1Img,
  stage2Img,
  stage3Img,
  stage4Img,
  organicCottonImg,
};
