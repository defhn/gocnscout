"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Maximize2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { FactoryImageItem, FeaturedProductItem } from "@/config/supplier-listing";

type LightboxItem = {
  url: string;
  title: string;
  subtitle?: string;
  badge?: string;
  meta?: string[];
  linkUrl?: string;
};

export function ManufacturerMediaShowcase({
  companyName,
  featuredProducts,
  factoryImages,
}: {
  companyName: string;
  featuredProducts: FeaturedProductItem[];
  factoryImages: FactoryImageItem[];
}) {
  const [lightboxItems, setLightboxItems] = useState<LightboxItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % lightboxItems.length,
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + lightboxItems.length) % lightboxItems.length,
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, lightboxItems.length]);

  function openProductLightbox(clickedProduct: FeaturedProductItem) {
    const items: LightboxItem[] = featuredProducts
      .filter((p) => Boolean(p.imageUrl))
      .map((p) => ({
        url: p.imageUrl!,
        title: p.name,
        subtitle: p.imageCaption || p.summary,
        badge: "OEM / ODM Product",
        meta: [
          p.priceRange ? `FOB: ${p.priceRange}` : "",
          p.moq ? `MOQ: ${p.moq}` : "",
          p.leadTime ? `Lead Time: ${p.leadTime}` : "",
          p.customization ? `Customization: ${p.customization}` : "",
        ].filter(Boolean),
        linkUrl: p.productUrl,
      }));
    const idx = items.findIndex((item) => item.url === clickedProduct.imageUrl && item.title === clickedProduct.name);
    if (idx >= 0) {
      setLightboxItems(items);
      setActiveIndex(idx);
    }
  }

  function openFactoryLightbox(idx: number) {
    const items: LightboxItem[] = factoryImages.map((img, i) => ({
      url: img.url,
      title: img.caption || `${companyName} — Facility Photo ${i + 1}`,
      badge: img.category || "Factory Facility",
    }));
    setLightboxItems(items);
    setActiveIndex(idx);
  }

  const activeItem = activeIndex !== null ? lightboxItems[activeIndex] : null;

  return (
    <>
      {/* Featured Products */}
      {featuredProducts.length > 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-950">Featured OEM / ODM Products</h2>
              <span className="text-[11px] font-medium text-slate-400">Click any photo to zoom</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {featuredProducts.map((product, idx) => (
                <div
                  key={`${product.name}-${idx}`}
                  className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40 flex flex-col"
                >
                  {product.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => openProductLightbox(product)}
                      className="group relative h-48 w-full overflow-hidden bg-slate-100 text-left cursor-pointer"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.imageCaption || `${product.name} — ${companyName}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-bold text-white opacity-90 group-hover:opacity-100">
                        <Maximize2 className="h-3 w-3" /> Zoom
                      </span>
                    </button>
                  ) : null}
                  <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-slate-950">{product.name}</h3>
                      {product.imageCaption ? (
                        <p className="text-[11px] font-medium text-teal-800">{product.imageCaption}</p>
                      ) : null}
                      {product.summary ? (
                        <p className="text-xs text-slate-600 leading-relaxed">{product.summary}</p>
                      ) : null}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-200/70">
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        {product.priceRange ? (
                          <span className="rounded bg-amber-50 border border-amber-200 text-amber-900 px-2 py-0.5">
                            FOB: {product.priceRange}
                          </span>
                        ) : null}
                        {product.moq ? (
                          <span className="rounded bg-teal-50 text-teal-800 px-2 py-0.5">
                            MOQ: {product.moq}
                          </span>
                        ) : null}
                        {product.leadTime ? (
                          <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5">
                            Lead Time: {product.leadTime}
                          </span>
                        ) : null}
                      </div>
                      {product.customization ? (
                        <div className="text-[11px] text-slate-500">
                          <strong>Customization:</strong> {product.customization}
                        </div>
                      ) : null}
                      {product.productUrl ? (
                        <a
                          href={product.productUrl}
                          target="_blank"
                          rel="noopener"
                          className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline pt-0.5"
                        >
                          View Official Product Spec <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Factory & Facilities Gallery */}
      {factoryImages.length > 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-950">Factory &amp; Production Facilities</h2>
              <span className="text-[11px] font-medium text-slate-400">Click any photo to inspect</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {factoryImages.map((img, idx) => (
                <figure
                  key={`${img.url}-${idx}`}
                  className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => openFactoryLightbox(idx)}
                    className="group relative h-52 w-full overflow-hidden bg-slate-100 text-left cursor-pointer"
                  >
                    <img
                      src={img.url}
                      alt={img.caption || `${companyName} ${img.category || "facility"} ${idx + 1}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {img.category ? (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {img.category}
                      </span>
                    ) : null}
                    <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-bold text-white opacity-90 group-hover:opacity-100">
                      <Maximize2 className="h-3 w-3" /> Zoom
                    </span>
                  </button>
                  {img.caption ? (
                    <figcaption className="px-3.5 py-2.5 text-xs font-medium text-slate-700 leading-relaxed">
                      {img.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Full-Screen Lightbox Modal */}
      {activeItem && activeIndex !== null ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close lightbox"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative bg-slate-950 flex items-center justify-center max-h-[68vh] min-h-[280px]">
              <img
                src={activeItem.url}
                alt={activeItem.title}
                className="max-h-[68vh] w-auto object-contain"
              />
              {lightboxItems.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + lightboxItems.length) % lightboxItems.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setActiveIndex((activeIndex + 1) % lightboxItems.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              ) : null}
            </div>

            <div className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {activeItem.badge ? (
                    <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                      {activeItem.badge}
                    </span>
                  ) : null}
                  <span className="text-xs text-slate-400">
                    {activeIndex + 1} / {lightboxItems.length}
                  </span>
                </div>
                {activeItem.linkUrl ? (
                  <a
                    href={activeItem.linkUrl}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
                  >
                    Open Official Product Page <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
              <h3 className="text-base font-extrabold text-slate-950">{activeItem.title}</h3>
              {activeItem.subtitle ? (
                <p className="text-xs text-slate-600 leading-relaxed">{activeItem.subtitle}</p>
              ) : null}
              {activeItem.meta && activeItem.meta.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-slate-700">
                  {activeItem.meta.map((m) => (
                    <span key={m} className="rounded bg-slate-100 px-2 py-0.5">
                      {m}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
