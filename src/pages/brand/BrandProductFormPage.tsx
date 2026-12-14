import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Button,
  ButtonLink,
  EditorialImage,
  ProductRevisionBadge,
  ProductStatusBadge,
  SectionHeading,
} from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { ROUTES } from '@/constants';
import { PRODUCT_CATEGORIES } from '@/data/catalog';
import { useAuth, useDocumentTitle } from '@/hooks';
import {
  adminService,
  computeStockStatusLocal,
  isSupabaseConfigured,
  productService,
  validateProductImageFile,
} from '@/services';
import {
  PRODUCT_IMAGE_ROLES,
  type BrandProductRecord,
  type GenderCategory,
  type ProductImageRole,
  type ProductVariantInput,
  type StagedProductImageInput,
} from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

const GENDER_OPTIONS: GenderCategory[] = ['Women', 'Men', 'Unisex'];
const SUGGESTED_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'] as const;

interface ProductFormState {
  name: string;
  shortDescription: string;
  detailedDescription: string;
  sku: string;
  productCategory: string;
  genderCategory: GenderCategory;

  sellingPriceInr: string;
  originalPriceInr: string;
  taxInfo: string;

  stockQuantity: string;
  lowStockThreshold: string;
  sizeOptions: string[];
  colorInput: string;
  colorOptions: string[];
  variants: ProductVariantInput[];

  materialComposition: string;
  fabricType: string;
  productWeight: string;
  careInstructions: string;
  countryOfOrigin: string;
  manufacturingDetails: string;
  packagingDetails: string;

  sustainableMaterials: string;
  circularityDetails: string;
  ethicalProduction: string;
  certificationsClaimed: string;
  endOfLifeInstructions: string;

  packageDimensions: string;
  dispatchTime: string;
  shippingInfo: string;
}

const INITIAL_FORM: ProductFormState = {
  name: '',
  shortDescription: '',
  detailedDescription: '',
  sku: '',
  productCategory: PRODUCT_CATEGORIES[0],
  genderCategory: 'Women',

  sellingPriceInr: '',
  originalPriceInr: '',
  taxInfo: 'Inclusive of applicable GST',

  stockQuantity: '10',
  lowStockThreshold: '5',
  sizeOptions: ['S', 'M', 'L'],
  colorInput: '',
  colorOptions: [],
  variants: [],

  materialComposition: '',
  fabricType: '',
  productWeight: '',
  careInstructions: '',
  countryOfOrigin: 'India',
  manufacturingDetails: '',
  packagingDetails: '',

  sustainableMaterials: '',
  circularityDetails: '',
  ethicalProduction: '',
  certificationsClaimed: '',
  endOfLifeInstructions: '',

  packageDimensions: '',
  dispatchTime: '2–4 business days',
  shippingInfo: '',
};

const inputCls =
  'min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 py-2 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none';
const textareaCls =
  'w-full border border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none';

export function BrandProductFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  useDocumentTitle(isEditing ? 'Edit Product' : 'Add New Product');

  const navigate = useNavigate();
  const { brand, user } = useAuth();
  const configured = isSupabaseConfigured();

  const [existingProduct, setExistingProduct] = useState<BrandProductRecord | null>(null);
  const [form, setForm] = useState<ProductFormState>(INITIAL_FORM);
  const [images, setImages] = useState<StagedProductImageInput[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [isLoadingProduct, setIsLoadingProduct] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [dynamicProductCategories, setDynamicProductCategories] = useState<string[]>([
    ...PRODUCT_CATEGORIES,
  ]);

  useEffect(() => {
    if (!configured) return;
    void adminService.listCategories(false).then((rows) => {
      const types = rows.filter((r) => r.kind === 'product_type' && r.isVisible).map((r) => r.name);
      if (types.length > 0) {
        setDynamicProductCategories(types);
      }
    });
  }, [configured]);

  useEffect(() => {
    if (!isEditing || !id || !brand?.id || !configured) {
      setIsLoadingProduct(false);
      return;
    }

    setIsLoadingProduct(true);
    setError(null);
    void productService
      .getBrandProductById(id, brand.id)
      .then((record) => {
        if (!record) {
          setError('Product not found or does not belong to your brand.');
          return;
        }
        setExistingProduct(record);
        const rev = record.pendingRevision;
        setForm({
          name: rev?.name ?? record.name,
          shortDescription: rev?.short_description ?? record.shortDescription,
          detailedDescription: rev?.detailed_description ?? record.detailedDescription,
          sku: rev?.sku ?? record.sku,
          productCategory: rev?.product_category ?? record.productCategory,
          genderCategory: rev?.gender_category ?? record.genderCategory,
          sellingPriceInr: String(rev?.selling_price_inr ?? record.sellingPriceInr),
          originalPriceInr:
            (rev && 'original_price_inr' in rev
              ? rev.original_price_inr
              : record.originalPriceInr) !== null &&
            (rev && 'original_price_inr' in rev
              ? rev.original_price_inr
              : record.originalPriceInr) !== undefined
              ? String(
                  rev && 'original_price_inr' in rev
                    ? rev.original_price_inr
                    : record.originalPriceInr,
                )
              : '',
          taxInfo: rev?.tax_info ?? record.taxInfo ?? '',
          stockQuantity: String(record.stockQuantity),
          lowStockThreshold: String(record.lowStockThreshold),
          sizeOptions: record.sizeOptions,
          colorInput: '',
          colorOptions: record.colorOptions,
          variants: record.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            size: v.size ?? '',
            color: v.color ?? '',
            priceOverrideInr: v.priceOverrideInr,
            stockQuantity: v.stockQuantity,
            isActive: v.isActive,
          })),
          materialComposition: rev?.material_composition ?? record.materialComposition ?? '',
          fabricType: rev?.fabric_type ?? record.fabricType ?? '',
          productWeight: rev?.product_weight ?? record.productWeight ?? '',
          careInstructions: rev?.care_instructions ?? record.careInstructions ?? '',
          countryOfOrigin: rev?.country_of_origin ?? record.countryOfOrigin ?? '',
          manufacturingDetails: rev?.manufacturing_details ?? record.manufacturingDetails ?? '',
          packagingDetails: rev?.packaging_details ?? record.packagingDetails ?? '',
          sustainableMaterials: rev?.sustainable_materials ?? record.sustainableMaterials ?? '',
          circularityDetails: rev?.circularity_details ?? record.circularityDetails ?? '',
          ethicalProduction: rev?.ethical_production ?? record.ethicalProduction ?? '',
          certificationsClaimed:
            rev && 'certifications_claimed' in rev
              ? rev.certifications_claimed ?? ''
              : record.certificationsClaimed ?? '',
          endOfLifeInstructions:
            rev?.end_of_life_instructions ?? record.endOfLifeInstructions ?? '',
          packageDimensions: rev?.package_dimensions ?? record.packageDimensions ?? '',
          dispatchTime: rev?.dispatch_time ?? record.dispatchTime ?? '',
          shippingInfo: rev?.shipping_info ?? record.shippingInfo ?? '',
        });
        setImages(
          record.images.map((img) => ({
            id: img.id,
            storagePath: img.storagePath,
            publicUrl: img.publicUrl,
            imageRole: img.imageRole,
            altText: img.altText,
          })),
        );
      })
      .catch((err) => setError(mapAuthErrorToFriendlyMessage(err)))
      .finally(() => setIsLoadingProduct(false));
  }, [brand?.id, configured, id, isEditing]);

  const totalVariantStock = useMemo(() => {
    if (form.variants.length > 0) {
      return form.variants.reduce(
        (sum, v) => sum + Math.max(0, Number(v.stockQuantity) || 0),
        0,
      );
    }
    return Math.max(0, Number(form.stockQuantity) || 0);
  }, [form.stockQuantity, form.variants]);

  const computedStockStatus = computeStockStatusLocal(
    totalVariantStock,
    Math.max(0, Number(form.lowStockThreshold) || 5),
  );

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    if (!user?.id || !configured) {
      setError('Configure Supabase and sign in as an approved brand partner to upload images.');
      return;
    }

    const files = Array.from(fileList);
    setError(null);
    setUploadNotice(null);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const validationError = validateProductImageFile(file);
        if (validationError) {
          throw new Error(validationError);
        }

        const uploaded = await productService.uploadProductMediaFile(
          user.id,
          file,
          'products',
          (pct) => {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            setUploadProgress(overall);
          },
        );

        const defaultRole: ProductImageRole =
          images.length === 0 && i === 0 ? 'main' : 'additional';

        setImages((prev) => [
          ...prev,
          {
            storagePath: uploaded.storagePath,
            publicUrl: uploaded.publicUrl,
            imageRole: defaultRole,
            altText: form.name.trim() ? `${form.name.trim()} view` : 'Product photograph',
          },
        ]);
      }
      setUploadNotice(`${files.length} image(s) uploaded to Supabase Storage.`);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setUploadProgress(null);
      event.target.value = '';
    }
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  }

  function toggleSizeOption(size: string) {
    setForm((prev) => {
      const exists = prev.sizeOptions.includes(size);
      const next = exists
        ? prev.sizeOptions.filter((s) => s !== size)
        : [...prev.sizeOptions, size];
      return { ...prev, sizeOptions: next };
    });
  }

  function addColorOption() {
    const trimmed = form.colorInput.trim();
    if (!trimmed) return;
    if (!form.colorOptions.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        colorOptions: [...prev.colorOptions, trimmed],
        colorInput: '',
      }));
    } else {
      setForm((prev) => ({ ...prev, colorInput: '' }));
    }
  }

  function addVariantRow() {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          sku: `${prev.sku || 'OA'}-${prev.variants.length + 1}`,
          size: prev.sizeOptions[0] ?? 'M',
          color: prev.colorOptions[0] ?? '',
          priceOverrideInr: null,
          stockQuantity: 5,
          isActive: true,
        },
      ],
    }));
  }

  async function handleSubmit(intent: 'draft' | 'submit') {
    setError(null);
    setSuccessMsg(null);

    if (!configured || !brand?.id || !user?.id) {
      setError('Supabase authentication and an approved brand profile are required.');
      return;
    }

    if (!form.name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!form.sku.trim()) {
      setError('Product SKU is required.');
      return;
    }
    const sellingPrice = Number(form.sellingPriceInr);
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      setError('Enter a valid selling price in Indian Rupees (greater than ₹0).');
      return;
    }
    const originalPrice = form.originalPriceInr.trim()
      ? Number(form.originalPriceInr)
      : null;
    if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < sellingPrice)) {
      setError('Original price (if provided) must be greater than or equal to the selling price.');
      return;
    }
    if (intent === 'submit') {
      if (!form.shortDescription.trim()) {
        setError('Short description is required before submitting for approval.');
        return;
      }
      if (images.length === 0) {
        setError('Upload at least one product image before submitting for approval.');
        return;
      }
    }

    setIsSaving(true);
    try {
      const saved = await productService.saveBrandProduct({
        productId: existingProduct?.id,
        brandId: brand.id,
        userId: user.id,
        name: form.name,
        shortDescription: form.shortDescription,
        detailedDescription: form.detailedDescription,
        sku: form.sku,
        productCategory: form.productCategory,
        genderCategory: form.genderCategory,
        sellingPriceInr: sellingPrice,
        originalPriceInr: originalPrice,
        taxInfo: form.taxInfo,
        stockQuantity: Math.max(0, Number(form.stockQuantity) || 0),
        lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 5),
        sizeOptions: form.sizeOptions,
        colorOptions: form.colorOptions,
        variants: form.variants,
        materialComposition: form.materialComposition,
        fabricType: form.fabricType,
        productWeight: form.productWeight,
        careInstructions: form.careInstructions,
        countryOfOrigin: form.countryOfOrigin,
        manufacturingDetails: form.manufacturingDetails,
        packagingDetails: form.packagingDetails,
        sustainableMaterials: form.sustainableMaterials,
        circularityDetails: form.circularityDetails,
        ethicalProduction: form.ethicalProduction,
        certificationsClaimed: form.certificationsClaimed,
        endOfLifeInstructions: form.endOfLifeInstructions,
        packageDimensions: form.packageDimensions,
        dispatchTime: form.dispatchTime,
        shippingInfo: form.shippingInfo,
        images,
        submitIntent: intent,
      });

      setExistingProduct(saved);
      const message =
        saved.revisionStatus === 'Pending Approval'
          ? 'Your updated details were queued for Owner/Admin review. Your existing published listing remains unchanged publicly until approved.'
          : intent === 'submit'
            ? 'Product submitted for OriginArc Owner/Admin approval (Pending Approval).'
            : 'Product saved as Draft.';

      setSuccessMsg(message);
      if (!isEditing) {
        navigate(`/brand/products/${saved.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoadingProduct) {
    return (
      <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
        Loading product specification...
      </div>
    );
  }

  const parsedSelling = Number(form.sellingPriceInr);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-6">
        <div>
          <Link
            to={ROUTES.brand.products}
            className="mb-3 inline-flex items-center gap-1.5 font-sans text-xs uppercase tracking-wideLabel text-stone-muted hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to My Products
          </Link>
          <SectionHeading
            as="h1"
            headingId="main-content"
            eyebrow={isEditing ? 'Edit Listing' : 'New Submission'}
            title={isEditing ? form.name || 'Edit Product' : 'Add New Product'}
            description="Complete product specifications, photography, INR pricing, inventory variants, and sustainability details. New submissions enter Pending Approval prior to public Shop release."
          />
        </div>

        {existingProduct && (
          <div className="flex flex-wrap items-center gap-2">
            <ProductStatusBadge status={existingProduct.status} />
            <ProductRevisionBadge revisionStatus={existingProduct.revisionStatus} />
          </div>
        )}
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase credentials missing"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to upload images to Supabase Storage and submit products."
        />
      )}

      {existingProduct?.isApproved && (
        <AlertBanner
          tone="info"
          title="Published Product Review Policy"
          description="Editing important product details on an already-published listing queues those changes for OriginArc Owner approval before they replace public storefront information."
        />
      )}

      {(existingProduct?.adminFeedback || existingProduct?.rejectionReason) && (
        <AlertBanner
          tone="warning"
          title="OriginArc Owner Feedback"
          description={
            existingProduct.adminFeedback ?? existingProduct.rejectionReason ?? ''
          }
        />
      )}

      {successMsg && (
        <AlertBanner tone="success" title="Saved" description={successMsg} />
      )}
      {error && <AlertBanner tone="warning" title="Please check form" description={error} />}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit('submit');
        }}
        className="space-y-8"
      >
        {/* SECTION A: BASIC INFORMATION */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="border-b border-stone-border pb-3">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Section A
            </p>
            <h2 className="mt-1 font-serif text-2xl text-forest">Basic Information</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="prod-name" label="Product Name" required>
              <input
                id="prod-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Undyed Banana Fibre Draped Tunic"
                className={inputCls}
              />
            </FormField>

            <FormField
              id="prod-brand"
              label="Approved Partner Brand"
              hint="Automatically linked to your authenticated brand account"
            >
              <input
                id="prod-brand"
                type="text"
                readOnly
                value={brand?.name ?? 'Approved Brand Studio'}
                className={`${inputCls} cursor-not-allowed bg-sand/40 text-stone-muted`}
              />
            </FormField>

            <FormField id="prod-sku" label="Product SKU" required>
              <input
                id="prod-sku"
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                placeholder="e.g., BL-TUNIC-001"
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-category" label="Product Category" required>
              <select
                id="prod-category"
                value={form.productCategory}
                onChange={(e) =>
                  setForm((p) => ({ ...p, productCategory: e.target.value }))
                }
                className={inputCls}
              >
                {dynamicProductCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="prod-gender" label="Gender Category" required>
              <select
                id="prod-gender"
                value={form.genderCategory}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    genderCategory: e.target.value as GenderCategory,
                  }))
                }
                className={inputCls}
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField id="prod-short-desc" label="Short Description" required>
            <input
              id="prod-short-desc"
              type="text"
              value={form.shortDescription}
              onChange={(e) =>
                setForm((p) => ({ ...p, shortDescription: e.target.value }))
              }
              placeholder="One-sentence editorial summary displayed on product cards"
              className={inputCls}
            />
          </FormField>

          <FormField id="prod-detailed-desc" label="Detailed Description">
            <textarea
              id="prod-detailed-desc"
              rows={4}
              value={form.detailedDescription}
              onChange={(e) =>
                setForm((p) => ({ ...p, detailedDescription: e.target.value }))
              }
              placeholder="Silhouette, fit notes, artisan techniques, and tactile feel..."
              className={textareaCls}
            />
          </FormField>
        </section>

        {/* SECTION B: PRODUCT IMAGES */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-border pb-3">
            <div>
              <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                Section B
              </p>
              <h2 className="mt-1 font-serif text-2xl text-forest">Product Images</h2>
              <p className="mt-1 font-sans text-xs text-stone-muted">
                Upload JPG, JPEG, PNG, or WebP files (max 5 MB each). Assign main, front, back,
                detail, or material texture roles and reorder images cleanly.
              </p>
            </div>

            <label className="inline-flex min-h-[2.5rem] cursor-pointer items-center gap-2 border border-forest bg-forest px-4 font-sans text-xs font-medium uppercase tracking-wideLabel text-alabaster hover:bg-forest-light">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>Upload Images</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => void handleFileSelect(e)}
                className="sr-only"
              />
            </label>
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1.5">
              <div className="flex justify-between font-sans text-xs text-forest">
                <span>Uploading to Supabase Storage...</span>
                <span className="tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden bg-sand">
                <div
                  className="h-full bg-terracotta transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {uploadNotice && (
            <p className="font-sans text-xs text-status-success">{uploadNotice}</p>
          )}

          {images.length === 0 ? (
            <div className="border border-dashed border-stone-border bg-alabaster p-8 text-center">
              <p className="font-serif text-lg text-forest">No product images uploaded yet</p>
              <p className="mt-1 font-sans text-xs text-stone-muted">
                Products without photography display a neutral OriginArc placeholder in preview,
                and require at least one uploaded image for admin submission.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((img, index) => (
                <div
                  key={`${img.storagePath}-${index}`}
                  className="flex flex-col border border-stone-border bg-alabaster p-3"
                >
                  <div className="relative aspect-[3/4] overflow-hidden border border-stone-border bg-sand/40">
                    <EditorialImage
                      src={img.publicUrl}
                      alt={img.altText || `Product view ${index + 1}`}
                      fallbackLabel="OriginArc Preview"
                    />
                    <span className="absolute left-2 top-2 border border-stone-border bg-alabaster/90 px-2 py-0.5 font-mono text-[0.65rem] text-forest">
                      #{index + 1} {index === 0 ? '(Primary)' : ''}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    <div>
                      <label
                        htmlFor={`img-role-${index}`}
                        className="block font-sans text-[0.65rem] font-semibold uppercase tracking-wideLabel text-stone-muted"
                      >
                        Image Role
                      </label>
                      <select
                        id={`img-role-${index}`}
                        value={img.imageRole}
                        onChange={(e) => {
                          const role = e.target.value as ProductImageRole;
                          setImages((prev) =>
                            prev.map((item, idx) =>
                              idx === index ? { ...item, imageRole: role } : item,
                            ),
                          );
                        }}
                        className="mt-1 min-h-[2.25rem] w-full border border-stone-border bg-surface px-2.5 font-sans text-xs text-forest"
                      >
                        {PRODUCT_IMAGE_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`img-alt-${index}`}
                        className="block font-sans text-[0.65rem] font-semibold uppercase tracking-wideLabel text-stone-muted"
                      >
                        Alt Description
                      </label>
                      <input
                        id={`img-alt-${index}`}
                        type="text"
                        value={img.altText}
                        onChange={(e) => {
                          const alt = e.target.value;
                          setImages((prev) =>
                            prev.map((item, idx) =>
                              idx === index ? { ...item, altText: alt } : item,
                            ),
                          );
                        }}
                        placeholder="Describe garment view or texture"
                        className="mt-1 min-h-[2.25rem] w-full border border-stone-border bg-surface px-2.5 font-sans text-xs text-forest"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveImage(index, -1)}
                          aria-label="Move image earlier"
                          className="inline-flex h-8 w-8 items-center justify-center border border-stone-border bg-surface text-forest disabled:opacity-40"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={index === images.length - 1}
                          onClick={() => moveImage(index, 1)}
                          aria-label="Move image later"
                          className="inline-flex h-8 w-8 items-center justify-center border border-stone-border bg-surface text-forest disabled:opacity-40"
                        >
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, idx) => idx !== index))
                        }
                        className="inline-flex h-8 items-center gap-1 border border-stone-border bg-surface px-2.5 font-sans text-xs text-status-danger hover:border-status-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION C: PRICING (INR) */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="border-b border-stone-border pb-3">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Section C
            </p>
            <h2 className="mt-1 font-serif text-2xl text-forest">Pricing (Indian Rupees)</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <FormField
              id="prod-selling-price"
              label="Selling Price (INR ₹)"
              required
              hint={
                Number.isFinite(parsedSelling) && parsedSelling > 0
                  ? `Formatted: ${formatCurrencyInr(parsedSelling)}`
                  : 'Enter numeric amount in ₹'
              }
            >
              <input
                id="prod-selling-price"
                type="number"
                min="1"
                step="1"
                required
                value={form.sellingPriceInr}
                onChange={(e) =>
                  setForm((p) => ({ ...p, sellingPriceInr: e.target.value }))
                }
                placeholder="e.g., 2499"
                className={inputCls}
              />
            </FormField>

            <FormField
              id="prod-original-price"
              label="Original Price / MRP (Optional INR ₹)"
              hint="Leave empty if not discounted"
            >
              <input
                id="prod-original-price"
                type="number"
                min="1"
                step="1"
                value={form.originalPriceInr}
                onChange={(e) =>
                  setForm((p) => ({ ...p, originalPriceInr: e.target.value }))
                }
                placeholder="e.g., 2999"
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-tax-info" label="Applicable Tax Information">
              <input
                id="prod-tax-info"
                type="text"
                value={form.taxInfo}
                onChange={(e) => setForm((p) => ({ ...p, taxInfo: e.target.value }))}
                placeholder="e.g., Inclusive of all taxes (GST 5%)"
                className={inputCls}
              />
            </FormField>
          </div>
        </section>

        {/* SECTION D: INVENTORY & VARIANTS */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="border-b border-stone-border pb-3">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Section D
            </p>
            <h2 className="mt-1 font-serif text-2xl text-forest">
              Inventory, Sizes &amp; Colour Variants
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <FormField
              id="prod-stock-qty"
              label={
                form.variants.length > 0
                  ? 'Total Stock (Computed from Variants)'
                  : 'Available Stock Quantity'
              }
            >
              <input
                id="prod-stock-qty"
                type="number"
                min="0"
                step="1"
                readOnly={form.variants.length > 0}
                value={form.variants.length > 0 ? totalVariantStock : form.stockQuantity}
                onChange={(e) =>
                  setForm((p) => ({ ...p, stockQuantity: e.target.value }))
                }
                className={`${inputCls} ${
                  form.variants.length > 0 ? 'bg-sand/40 text-stone-muted' : ''
                }`}
              />
            </FormField>

            <FormField id="prod-low-threshold" label="Low-Stock Alert Threshold">
              <input
                id="prod-low-threshold"
                type="number"
                min="0"
                step="1"
                value={form.lowStockThreshold}
                onChange={(e) =>
                  setForm((p) => ({ ...p, lowStockThreshold: e.target.value }))
                }
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-stock-status" label="Computed Stock Status">
              <input
                id="prod-stock-status"
                type="text"
                readOnly
                value={computedStockStatus}
                className={`${inputCls} cursor-not-allowed bg-sand/40 text-forest`}
              />
            </FormField>
          </div>

          <div className="grid gap-6 border-t border-stone-border pt-5 sm:grid-cols-2">
            <div>
              <p className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest">
                Size Options
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SUGGESTED_SIZES.map((size) => {
                  const selected = form.sizeOptions.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleSizeOption(size)}
                      className={`min-h-[2.25rem] border px-3 font-sans text-xs ${
                        selected
                          ? 'border-forest bg-forest text-alabaster'
                          : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest">
                Colour Options
              </p>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={form.colorInput}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, colorInput: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addColorOption();
                    }
                  }}
                  placeholder="e.g., Undyed Cream, Terracotta"
                  className={inputCls}
                />
                <Button type="button" variant="secondary" onClick={addColorOption}>
                  Add
                </Button>
              </div>
              {form.colorOptions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {form.colorOptions.map((color) => (
                    <span
                      key={color}
                      className="inline-flex items-center gap-1.5 border border-stone-border bg-sand/50 px-2.5 py-1 font-sans text-xs text-forest"
                    >
                      <span>{color}</span>
                      <button
                        type="button"
                        aria-label={`Remove colour ${color}`}
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            colorOptions: p.colorOptions.filter((c) => c !== color),
                          }))
                        }
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-stone-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest">
                  Size / Colour Variant SKUs (Optional)
                </p>
                <p className="text-xs text-stone-muted">
                  Add rows below if you track separate stock counts or SKU codes per size and colour.
                </p>
              </div>
              <Button type="button" variant="secondary" onClick={addVariantRow}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Variant Row
              </Button>
            </div>

            {form.variants.length > 0 && (
              <div className="overflow-x-auto border border-stone-border">
                <table className="w-full min-w-[40rem] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-wideLabel text-forest">
                      <th className="px-3 py-2.5">Variant SKU</th>
                      <th className="px-3 py-2.5">Size</th>
                      <th className="px-3 py-2.5">Colour</th>
                      <th className="px-3 py-2.5">Stock Qty</th>
                      <th className="px-3 py-2.5">Price Override (₹)</th>
                      <th className="px-3 py-2.5 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/70">
                    {form.variants.map((variant, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={variant.sku}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.map((v, i) =>
                                  i === idx ? { ...v, sku: val } : v,
                                ),
                              }));
                            }}
                            className="min-h-[2.1rem] w-full border border-stone-border bg-alabaster px-2 text-forest"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={variant.size}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.map((v, i) =>
                                  i === idx ? { ...v, size: val } : v,
                                ),
                              }));
                            }}
                            placeholder="M"
                            className="min-h-[2.1rem] w-20 border border-stone-border bg-alabaster px-2 text-forest"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={variant.color}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.map((v, i) =>
                                  i === idx ? { ...v, color: val } : v,
                                ),
                              }));
                            }}
                            placeholder="Oat Sand"
                            className="min-h-[2.1rem] w-28 border border-stone-border bg-alabaster px-2 text-forest"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            value={variant.stockQuantity}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.map((v, i) =>
                                  i === idx ? { ...v, stockQuantity: val } : v,
                                ),
                              }));
                            }}
                            className="min-h-[2.1rem] w-20 border border-stone-border bg-alabaster px-2 text-forest"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            value={variant.priceOverrideInr ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.map((v, i) =>
                                  i === idx
                                    ? {
                                        ...v,
                                        priceOverrideInr: raw ? Number(raw) : null,
                                      }
                                    : v,
                                ),
                              }));
                            }}
                            placeholder="Default"
                            className="min-h-[2.1rem] w-24 border border-stone-border bg-alabaster px-2 text-forest"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove variant row"
                            className="text-status-danger hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* SECTION E: PRODUCT DETAILS */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="border-b border-stone-border pb-3">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Section E
            </p>
            <h2 className="mt-1 font-serif text-2xl text-forest">Product Details</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="prod-material-comp" label="Material Composition">
              <input
                id="prod-material-comp"
                type="text"
                value={form.materialComposition}
                onChange={(e) =>
                  setForm((p) => ({ ...p, materialComposition: e.target.value }))
                }
                placeholder="e.g., 70% Organic Cotton, 30% Banana Bast Fibre"
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-fabric-type" label="Fabric Type">
              <input
                id="prod-fabric-type"
                type="text"
                value={form.fabricType}
                onChange={(e) => setForm((p) => ({ ...p, fabricType: e.target.value }))}
                placeholder="e.g., Handloom Plain Weave"
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-weight" label="Product Weight (Optional)">
              <input
                id="prod-weight"
                type="text"
                value={form.productWeight}
                onChange={(e) =>
                  setForm((p) => ({ ...p, productWeight: e.target.value }))
                }
                placeholder="e.g., 320 g"
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-origin" label="Country of Origin">
              <input
                id="prod-origin"
                type="text"
                value={form.countryOfOrigin}
                onChange={(e) =>
                  setForm((p) => ({ ...p, countryOfOrigin: e.target.value }))
                }
                placeholder="e.g., India"
                className={inputCls}
              />
            </FormField>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <FormField id="prod-care" label="Care Instructions">
              <textarea
                id="prod-care"
                rows={3}
                value={form.careInstructions}
                onChange={(e) =>
                  setForm((p) => ({ ...p, careInstructions: e.target.value }))
                }
                placeholder="Cold gentle wash, shade dry..."
                className={textareaCls}
              />
            </FormField>

            <FormField id="prod-mfg" label="Manufacturing Details">
              <textarea
                id="prod-mfg"
                rows={3}
                value={form.manufacturingDetails}
                onChange={(e) =>
                  setForm((p) => ({ ...p, manufacturingDetails: e.target.value }))
                }
                placeholder="Small-batch weaving workshop in..."
                className={textareaCls}
              />
            </FormField>

            <FormField id="prod-packaging" label="Packaging Details">
              <textarea
                id="prod-packaging"
                rows={3}
                value={form.packagingDetails}
                onChange={(e) =>
                  setForm((p) => ({ ...p, packagingDetails: e.target.value }))
                }
                placeholder="Plastic-free cotton dust bag and FSC kraft mailer..."
                className={textareaCls}
              />
            </FormField>
          </div>
        </section>

        {/* SECTION F: SUSTAINABILITY INFORMATION */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="border-b border-stone-border pb-3">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Section F
            </p>
            <h2 className="mt-1 font-serif text-2xl text-forest">
              Sustainability Information
            </h2>
            <p className="mt-1 font-sans text-xs text-stone-muted">
              Certifications are optional and are reviewed by OriginArc before any verified claim
              is presented on the storefront.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="prod-sust-mat" label="Sustainable Materials Used">
              <textarea
                id="prod-sust-mat"
                rows={3}
                value={form.sustainableMaterials}
                onChange={(e) =>
                  setForm((p) => ({ ...p, sustainableMaterials: e.target.value }))
                }
                className={textareaCls}
              />
            </FormField>

            <FormField id="prod-circularity" label="Circularity Details">
              <textarea
                id="prod-circularity"
                rows={3}
                value={form.circularityDetails}
                onChange={(e) =>
                  setForm((p) => ({ ...p, circularityDetails: e.target.value }))
                }
                className={textareaCls}
              />
            </FormField>

            <FormField id="prod-ethical" label="Ethical Production Information">
              <textarea
                id="prod-ethical"
                rows={3}
                value={form.ethicalProduction}
                onChange={(e) =>
                  setForm((p) => ({ ...p, ethicalProduction: e.target.value }))
                }
                className={textareaCls}
              />
            </FormField>

            <FormField id="prod-eol" label="End-of-Life or Recycling Instructions">
              <textarea
                id="prod-eol"
                rows={3}
                value={form.endOfLifeInstructions}
                onChange={(e) =>
                  setForm((p) => ({ ...p, endOfLifeInstructions: e.target.value }))
                }
                className={textareaCls}
              />
            </FormField>
          </div>

          <FormField
            id="prod-certs"
            label="Certifications (Optional)"
            hint="List relevant product or mill certifications for admin verification"
          >
            <input
              id="prod-certs"
              type="text"
              value={form.certificationsClaimed}
              onChange={(e) =>
                setForm((p) => ({ ...p, certificationsClaimed: e.target.value }))
              }
              placeholder="e.g., GOTS Organic (Yarn), OEKO-TEX Standard 100"
              className={inputCls}
            />
          </FormField>
        </section>

        {/* SECTION G: SHIPPING INFORMATION */}
        <section className="space-y-5 border border-stone-border bg-surface p-6">
          <div className="border-b border-stone-border pb-3">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Section G
            </p>
            <h2 className="mt-1 font-serif text-2xl text-forest">Shipping Information</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="prod-dimensions" label="Package Dimensions (Optional)">
              <input
                id="prod-dimensions"
                type="text"
                value={form.packageDimensions}
                onChange={(e) =>
                  setForm((p) => ({ ...p, packageDimensions: e.target.value }))
                }
                placeholder="e.g., 32 x 24 x 6 cm"
                className={inputCls}
              />
            </FormField>

            <FormField id="prod-dispatch" label="Dispatch Preparation Time">
              <input
                id="prod-dispatch"
                type="text"
                value={form.dispatchTime}
                onChange={(e) =>
                  setForm((p) => ({ ...p, dispatchTime: e.target.value }))
                }
                placeholder="e.g., 2–4 business days"
                className={inputCls}
              />
            </FormField>
          </div>

          <FormField id="prod-shipping-notes" label="Shipping Information">
            <textarea
              id="prod-shipping-notes"
              rows={2}
              value={form.shippingInfo}
              onChange={(e) =>
                setForm((p) => ({ ...p, shippingInfo: e.target.value }))
              }
              placeholder="Dispatched directly from studio workshop; returns handled under OriginArc return policy."
              className={textareaCls}
            />
          </FormField>
        </section>

        {/* FORM ACTIONS */}
        <div className="flex flex-wrap items-center justify-between gap-4 border border-stone-border bg-sand/50 p-5">
          <ButtonLink to={ROUTES.brand.products} variant="secondary">
            Cancel
          </ButtonLink>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving || !configured}
              onClick={() => void handleSubmit('draft')}
            >
              {existingProduct?.isApproved ? 'Unpublish to Draft' : 'Save as Draft'}
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving || !configured}>
              {isSaving
                ? 'Saving...'
                : existingProduct?.isApproved
                  ? 'Submit Changes for Admin Approval'
                  : 'Submit for Admin Approval'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
