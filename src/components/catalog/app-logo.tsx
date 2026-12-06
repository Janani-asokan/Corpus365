import { ProductIcon } from "@/components/ui/product-icon";
import { mediaUrl } from "@/server/services/media.service";
import { cn } from "@/lib/cn";

const SIZES = { sm: "size-10 rounded-lg", md: "size-14 rounded-xl", lg: "size-20 rounded-2xl", xl: "size-24 rounded-2xl" } as const;

/** A publisher's uploaded logo, or the built-in icon tile for first-party products. */
export function AppLogo({
  product,
  size = "md",
  className,
}: {
  product: { name: string; icon: string; type: "app" | "hardware"; logoAssetId: string | null };
  size?: keyof typeof SIZES;
  className?: string;
}) {
  if (product.logoAssetId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- immutable DB-served asset, sized by CSS
      <img
        src={mediaUrl(product.logoAssetId)!}
        alt=""
        className={cn("shrink-0 border border-line bg-white object-contain p-1", SIZES[size], className)}
        loading="lazy"
        decoding="async"
      />
    );
  }
  if (product.icon && product.icon !== "app") return <ProductIcon icon={product.icon} type={product.type} size={size === "xl" ? "lg" : size === "lg" ? "lg" : size} className={className} />;
  // Fallback monogram for publisher apps without a logo yet.
  return (
    <div aria-hidden className={cn("grid shrink-0 place-items-center bg-ink font-semibold text-white", SIZES[size], className)}>
      {product.name.slice(0, 1).toUpperCase()}
    </div>
  );
}
