'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux';
import { useVisitorUuid } from '@/utils/uuidContext';

import {
  useAddWishlistMutation,
  useRemoveWishlistMutation,
  useGetWishlistQuery,
} from '@/store/api/wishlistApi';

import { addProduct, openModal, removeProduct } from '@/store/compareSlice';
import type { RootState, AppDispatch } from '@/store/store';
import OptimizedImage from '../OptimizedImage';
import { CloudRain, Leaf } from 'lucide-react';
import { EU_LABEL_TIPS, getFuelEfficiencyMeta, getWetGripMeta } from '@/utils/euLabelMapping';
import { resolveEuLabelData, type TyreLabelInfo } from '@/utils/euTyreLabel';
import SavingsPercentBadge from '@/components/elements/SavingsPercentBadge';
import {
  formatSavingsPercent,
  highestPrice,
  lowestPrice,
} from '@/libs/savings';
import {
  buildVendorExitUrl,
  onVendorExitClick,
} from '@/libs/analytics/vendorExit';
import VendorExitLink from '@/components/elements/VendorExitLink';
import ProductProof from '@/components/elements/ProductProof';
import { formatEuro, shippingLabel, shopLabel, SPOT_LABEL, toMoneyNumber } from '@/libs/money';
import PriceSparkline from '@/components/elements/PriceSparkline';
import { productImageSrc } from '@/libs/productImage';

interface RelatedCheaperItem {
  _id: string;
  brand_name: string;
  price: number;
}

interface ProductCardProps {
  _id: string;
  slug: string;
  brand_logo: string;
  product_image: string | string[];
  awin_image_url?: string;
  merchant_thumb_url?: string;
  merchant_image_url?: string;
  merchant_product_third_category: string;
  brand_name: string;
  search_price: number;
  average_rating: number;
  rating_count: number;
  cheapest_offer: number;
  expensive_offer: number;
  savings_percent: string;
  savings_amount: number;
  related_cheaper: RelatedCheaperItem[] | string;
  product_name: string;
  dimensions: string;
  fuel_class: string;
  wet_grip: string;
  noise_class: string;
  in_stock: string;
  showCompareButton?: boolean;
  offers?: Offer[];
  total_offers?: number;
  isPriority?: boolean;
  width?: string;
  height?: string;
  diameter?: string;
  lastIndex?: string;
  speedIndex?: string;
  ean?: string;
  tyre_label_info?: TyreLabelInfo | null;
  price_trend?: { points?: [string, number][] } | null;
}
interface Offer {
  brand: string;
  vendor_logo: string;
  vendor: string;
  brand_name: string;
  product_category: string;
  product_name: string;
  price: string;
  vendor_id: string;
  aw_deep_link: string;
  savings_percent: string;
  delivery_cost: string | number;
  delivery_time: string;
  payment_icons: string[];
  original_affiliate_url: string;
  affiliate_product_cloak_url: string;
  /** True reason for the label, set by the API (see SPOT_LABEL) */
  spot?: string;
  /** A fourth shop with its own reason, e.g. the fastest */
  extra?: boolean;
}
interface WishlistProduct {
  _id: string;
  brand_logo: string;
  product_image: string;
  merchant_product_third_category: string;
  brand_name: string;
  search_price: number;
  average_rating: number;
  rating_count: number;
  cheapest_offer: number;
  expensive_offer: number;
  savings_percent: string;
  savings_amount: number;
  product_name: string;
  dimensions: string;
  fuel_class: string;
  wet_grip: string;
  noise_class: string;
  in_stock: string;
  favoritedAt?: string;
}


const ProductCard: React.FC<ProductCardProps> = ({
  _id,
  slug,
  brand_logo,
  product_image,
  awin_image_url,
  merchant_thumb_url,
  merchant_image_url,
  merchant_product_third_category,
  brand_name,
  search_price,
  average_rating,
  cheapest_offer,
  expensive_offer,
  savings_percent,
  offers,
  total_offers,
  product_name,
  dimensions,
  fuel_class,
  wet_grip,
  noise_class,
  in_stock,
  price_trend,
  showCompareButton = true,
  isPriority = false,
  width,
  height,
  diameter,
  lastIndex,
  speedIndex,
  ean,
  tyre_label_info,
}) => {

  const dispatch = useDispatch<AppDispatch>();
  const uuid = useVisitorUuid();
  const { src: mainImage, fallbacks: imageFallbacks } = productImageSrc(
    product_image,
    awin_image_url,
    [merchant_thumb_url, merchant_image_url]
  );

  const savingsLabel = useMemo(() => {
    return formatSavingsPercent(
      lowestPrice(cheapest_offer, search_price),
      highestPrice(expensive_offer),
    );
  }, [expensive_offer, cheapest_offer, search_price]);

  const euLabel = useMemo(
    () =>
      resolveEuLabelData({
        brand_name,
        product_name,
        ean,
        dimensions,
        width,
        lastIndex,
        speedIndex,
        fuel_class,
        wet_grip,
        noise_class,
        merchant_product_third_category,
        tyre_label_info,
        slug,
      }),
    [
      brand_name,
      product_name,
      ean,
      dimensions,
      width,
      lastIndex,
      speedIndex,
      fuel_class,
      wet_grip,
      noise_class,
      merchant_product_third_category,
      tyre_label_info,
      slug,
    ],
  );

  const fuelLetter = euLabel.fuel;
  const wetLetter = euLabel.wet;
  const noiseLetter = euLabel.noiseClass;

  const { data: wishlistData } = useGetWishlistQuery();
  const [addWishlist] = useAddWishlistMutation();
  const [removeWishlist] = useRemoveWishlistMutation();
const fuelMeta = getFuelEfficiencyMeta(fuelLetter || fuel_class);
const wetMeta = getWetGripMeta(wetLetter || wet_grip);
  // Ensure wishlist is always an array
  const wishlist: WishlistProduct[] = useMemo(() => {
    return wishlistData?.wishlist ?? [];
  }, [wishlistData]);

  const isFavorited = useMemo(() => {
    return wishlist.some(item => item._id === _id);
  }, [wishlist, _id]);

  const handleToggleWishlist = async () => {
    try {
      if (isFavorited) {
        await removeWishlist(_id);
        toast.success('Von der Wunschliste entfernt');
      } else {
        await addWishlist(_id);
        toast.success('Zu den Favoriten hinzugefügt');
      }
    } catch {
      toast.error('Etwas ist schiefgelaufen.');
    }
  };

  const compareProducts = useSelector(
    (state: RootState) => state.compare.products
  );

  const isAlreadyCompared = compareProducts.find(p => p._id === _id);
  const handleCompare = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAlreadyCompared) {
      dispatch(removeProduct(_id));
      toast.success('Aus dem Vergleich entfernt');
      return;
    }

    if (compareProducts.length >= 4) {
      toast.error('Maximal 4 Reifen im Vergleich');
      dispatch(openModal());
      return;
    }

    dispatch(
      addProduct({
        _id,
        slug,
        product_name,
        brand_name,
        product_image: mainImage,
        awin_image_url,
        dimensions,
        search_price,
        cheapest_offer,
        expensive_offer,
        savings_percent: savingsLabel || savings_percent,
        fuel_class,
        wet_grip,
        noise_class,
        lastIndex,
        speedIndex,
        width,
        height,
        diameter,
        merchant_product_third_category,
        average_rating,
        in_stock,
      })
    );
    toast.success(
      compareProducts.length === 0
        ? 'Erster Reifen im Vergleich — wählen Sie einen zweiten'
        : 'Zum Vergleich hinzugefügt'
    );
    if (compareProducts.length >= 1) dispatch(openModal());
  };

  const gradeFuelColor = (grade: string) => {
    switch ((grade || '').toUpperCase()) {
      case 'A':
        return '#2d8934';
      case 'B':
        return '#a4c600';
      case 'C':
        return '#FFC300'; // Deeper yellow, better contrast on white
      case 'D':
        return '#f5b602';
      case 'E':
      case 'F':
      case 'G':
        return '#e81401';
      default:
        return '#404042';
    }
  };
  const gradeFuelBgColor = (grade: string) => {
    switch ((grade || '').toUpperCase()) {
      case 'A':
        return '#2d893445';
      case 'B':
        return '#a4c60045';
      case 'C':
        return '#FFC30045'; // Deeper yellow, better contrast on white
      case 'D':
        return '#f5b60245';
      case 'E':
      case 'F':
      case 'G':
        return '#e8140145';
      default:
        return '#40404245';
    }
  };
  const gradeGripColor = (grade: string) => {
    switch ((grade || '').toUpperCase()) {
      case 'A':
        return '#2c5aa9';
      case 'B':
        return '#377ac1';
      case 'C':
        return '#5ba7db';
      case 'D':
        return '#87c2ea';
      default:
        return '#b7e4f9';
    }
  };
  const gradeGripBgColor = (grade: string) => {
    switch ((grade || '').toUpperCase()) {
      case 'A':
        return '#2c5aa945';
      case 'B':
        return '#377ac145';
      case 'C':
        return '#5ba7db45';
      case 'D':
        return '#87c2ea45';
      default:
        return '#b7e4f945';
    }
  };
 
  const offerCount = Math.max(
    Array.isArray(offers) ? offers.length : 0,
    Number(total_offers) || 0,
  );
  const isInStock = in_stock === 'true';
  const singlePrice =
    toMoneyNumber(cheapest_offer) === toMoneyNumber(expensive_offer);

  // The three cheapest shops, in price order.
  const shown = Array.isArray(offers)
    ? offers
        .filter(o => !o.extra)
        .sort(
          (a, b) =>
            Number((a as { in_stock?: boolean }).in_stock === false) - Number((b as { in_stock?: boolean }).in_stock === false) ||
            (toMoneyNumber(a.price) ?? 0) - (toMoneyNumber(b.price) ?? 0)
        )
        .slice(0, 3)
    : [];
  const best = shown[0];
  const extra = Array.isArray(offers) ? offers.find(o => o.extra) : undefined;
  const PLACE = ['best_price', 'second_price', 'third_price'];
  const days = (o: Offer) => /\d+(?:\s*[-–]\s*\d+)?\s*(?:Werk)?tage?/i.exec(String(o.delivery_time ?? ''))?.[0].replace(/\s*[-–]\s*/, '–') ?? '';
  const exit = (item: Offer, instruction: string) => ({
    href: buildVendorExitUrl({
      token: item.affiliate_product_cloak_url,
      productId: _id,
      uuid,
      from: 'product-card',
      vendor: item.vendor,
      vendorId: item.vendor_id,
      brand: brand_name,
      instruction,
    }),
    onExit: () =>
      onVendorExitClick({
        productId: _id,
        productName: product_name,
        brandName: brand_name,
        vendor: item.vendor,
        vendorId: item.vendor_id,
        source: 'product-card',
        instruction,
        vendorPrice: toMoneyNumber(item.price) ?? undefined,
      }),
  });

  // name the tyre in the image alt (it is also the link text of the image link)
  const imageAlt = [
    brand_name && !String(product_name || '').toLowerCase().startsWith(String(brand_name).toLowerCase()) ? brand_name : '',
    product_name,
    dimensions && !String(product_name || '').includes(dimensions) ? dimensions : '',
  ].filter(Boolean).join(' ').trim() || 'Reifen';

  return (
    <div className="product-card-item product-card-v2 group bg-mono-0 border border-[#E9ECF3] rounded-[16px] transition-all ease-out flex h-full w-full flex-col duration-300 hover:border-[#C9D6FC] hover:-translate-y-0.5">
      {/* Phones (< 640px): image left, key facts right — same information,
          roughly half the height. Tablet/desktop keep the stacked layout. */}
      <div className="p-card-top flex flex-col max-sm:flex-row max-sm:items-start max-sm:gap-3 max-sm:px-3 max-sm:pt-3">
      {/* ---------- Image stage ---------- */}
      <div className="p-card-header p-2.5 relative max-sm:p-0 max-sm:w-[104px] max-sm:shrink-0">
        <div className="card-header-image relative w-full h-[148px] max-sm:h-[112px] bg-[#F5F7FB] flex items-center justify-center rounded-[12px] overflow-hidden">
          {/* The image sits inside the link so the link has a text equivalent
              (the image alt). An empty overlay link with only aria-label is
              reported by crawlers/SEO tools as a link without anchor text. */}
          <Link
            href={`/produkte/${slug}`}
            prefetch
            className="absolute inset-0 z-10 flex items-center justify-center"
          >
            <OptimizedImage
              className="w-auto h-[132px] max-sm:h-[92px] max-sm:max-w-[96px] object-contain transition-transform duration-300 group-hover:scale-[1.04] pointer-events-none"
              width={320}
              height={159}
              src={mainImage}
              alt={imageAlt}
              fetchPriority={isPriority ? 'high' : 'auto'}
              priority={isPriority}
              sizes="(max-width: 640px) 104px, (max-width: 1024px) 30vw, 22vw"
              fallbacks={imageFallbacks}
              fallback="/images/realistic-complete-set-car-wheels-2.png"
            />
          </Link>

          <div className="status-area absolute top-2 left-2 right-2 max-sm:top-1 max-sm:right-1 max-sm:left-auto z-50 flex items-start justify-between pointer-events-none">
            <p className="review-rating max-sm:hidden pointer-events-auto inline-flex items-center gap-1 rounded-full bg-mono-0/95 px-2 py-1 text-[12px] font-medium font-secondary leading-none text-[#16171A] shadow-[0_1px_3px_rgba(16,24,40,0.08)]">
              <Image
                src="/images/icons/stars.svg"
                alt="average rating"
                width={13}
                height={13}
                loading="lazy"
              />
              {Number(average_rating) > 0 ? (
                <span>
                  {Number(average_rating).toFixed(1).replace('.', ',')}
                </span>
              ) : null}
            </p>

            <button
              onClick={handleToggleWishlist}
              aria-label={isFavorited ? 'Von der Wunschliste entfernen' : 'Zu den Favoriten hinzufügen'}
              className="pointer-events-auto cursor-pointer inline-flex h-8 w-8 max-sm:h-7 max-sm:w-7 items-center justify-center rounded-full bg-mono-0/95 shadow-[0_1px_3px_rgba(16,24,40,0.08)] transition-transform hover:scale-110"
            >
              <div className="relative w-[18px] h-[18px]">
                <OptimizedImage
                  src={
                    isFavorited
                      ? '/images/icons/heart-filled.svg'
                      : '/images/icons/heart.svg'
                  }
                  alt="favorite"
                  fill
                  className="object-contain"
                  loading="lazy"
                />
              </div>
            </button>
          </div>

          <ProductProof
            productId={_id}
            slug={slug}
            className="absolute top-11 left-2 max-sm:top-auto max-sm:bottom-1 max-sm:left-1 z-40"
          />
          <span className="product-sku max-sm:hidden pointer-events-none absolute bottom-2 left-2 z-40 rounded-[6px] bg-[#16171A]/85 px-2 py-1 text-[12px] font-semibold font-secondary leading-none text-mono-0 tabular-nums">
            {dimensions}
          </span>
          {savingsLabel ? (
            <div className="absolute bottom-2 right-2 z-40 rounded-[6px] bg-mono-0 max-sm:hidden">
              <SavingsPercentBadge label={savingsLabel} tooltipPlacement="left" />
            </div>
          ) : null}
        </div>
      </div>

      {/* ---------- Key facts ---------- */}
      <div className="p-card-info px-4 pt-2 max-sm:p-0 max-sm:min-w-0 max-sm:flex-1">
        <div className="card-header-bottom flex items-center gap-2 max-sm:flex-wrap max-sm:gap-x-2 max-sm:gap-y-0.5 justify-between w-full mb-2 max-sm:mb-1">
          <div className="h-[35px] max-sm:h-[22px] min-w-0 max-w-[130px] max-sm:max-w-full flex items-center justify-start">
            {brand_logo ? (
              <Image
                loading="lazy"
                src={brand_logo}
                className="h-[30px] max-sm:h-[20px] w-auto object-contain mr-auto"
                alt="product brand"
                width={110}
                height={35}
              />
            ) : (
              <p className="text-[#404042] text-[14px] max-sm:text-[13px] font-semibold font-secondary truncate">
                {brand_name}
              </p>
            )}
          </div>
          <p
            className={`inline-flex shrink-0 items-center gap-1.5 max-sm:gap-1 whitespace-nowrap text-[12px] max-sm:text-[11px] font-medium font-secondary ${
              isInStock ? 'text-[#1F7A3A]' : 'text-[#B42318]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isInStock ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
              }`}
            />
            {isInStock ? 'Auf Lager' : 'Nicht Verfügbar'}
          </p>
        </div>

        <h3 className="h6 text-[15px] max-sm:text-[14px] text-[#16171A] min-h-[38px] max-sm:min-h-0 font-semibold font-primary leading-[1.3] line-clamp-2 mb-1 max-sm:mb-0.5">
          <Link href={`/produkte/${slug}`} className="underline decoration-[#C5CAD6] underline-offset-[3px] hover:text-primary-100 hover:decoration-primary-100 transition-colors">
            {[brand_name, product_name].filter(Boolean).join(' ')}
          </Link>
        </h3>

        <p className="tyres-category text-left capitalize text-[#6B6E76] text-[13px] max-sm:text-[12px] font-secondary mb-3 max-sm:mb-1.5">
          {merchant_product_third_category}
          {merchant_product_third_category && dimensions ? ' · ' : ''}
          {dimensions}
        </p>

        {/* EU label */}
        <ul className="attributes flex items-center gap-1.5 max-sm:gap-1 flex-wrap mb-2 max-sm:mb-0">
          {fuelLetter && (
            <li className="fuelclass inline-flex items-center gap-1.5 rounded-[8px] border border-[#EEF0F4] pl-1.5 pr-1 py-1 max-sm:py-0.5 font-secondary text-[13px] max-sm:text-[12px]">
              <span
                className="tooltip tooltip-bottom cursor-pointer flex items-center"
                data-tip={EU_LABEL_TIPS.fuel}
              >
                <Image src="/images/icons/fuel.svg" alt="Fuel Class" width={14} height={14} loading="lazy" />
              </span>
              <span
                className="rounded-[5px] px-1.5 leading-[20px] font-semibold"
                style={{ color: gradeFuelColor(fuelLetter), background: gradeFuelBgColor(fuelLetter) }}
              >
                {fuelLetter}
              </span>
            </li>
          )}
          {wetLetter && (
            <li className="fuelconsumption inline-flex items-center gap-1.5 rounded-[8px] border border-[#EEF0F4] pl-1.5 pr-1 py-1 max-sm:py-0.5 font-secondary text-[13px] max-sm:text-[12px]">
              <span
                className="tooltip tooltip-bottom cursor-pointer flex items-center"
                data-tip={EU_LABEL_TIPS.wet}
              >
                <Image src="/images/icons/heavy-rain.png" alt="Wet Grip" width={14} height={14} loading="lazy" />
              </span>
              <span
                className="rounded-[5px] px-1.5 leading-[20px] font-semibold"
                style={{ color: gradeGripColor(wetLetter), background: gradeGripBgColor(wetLetter) }}
              >
                {wetLetter}
              </span>
            </li>
          )}
          {noiseLetter && (
            <li className="externalrollingnoiseindbt inline-flex items-center gap-1.5 rounded-[8px] border border-[#EEF0F4] px-1.5 py-1 max-sm:py-0.5 font-secondary text-[13px] max-sm:text-[12px] font-semibold text-[#404042]">
              <span
                className="tooltip tooltip-bottom cursor-pointer flex items-center"
                data-tip={EU_LABEL_TIPS.noise}
              >
                <Image src="/images/icons/noise.svg" alt="External Rolling Noise" width={14} height={14} loading="lazy" />
              </span>
              <span className="leading-[20px]">{noiseLetter}</span>
            </li>
          )}
          {Number(average_rating) > 0 ? (
            <li className="sm:hidden inline-flex items-center gap-1 px-1 font-secondary text-[12px] font-medium text-[#16171A]">
              <Image src="/images/icons/stars.svg" alt="Bewertung" width={12} height={12} loading="lazy" />
              {Number(average_rating).toFixed(1).replace('.', ',')}
            </li>
          ) : null}
        </ul>
      </div>
      </div>

      {/* ---------- Body ---------- */}
      <div className="p-card-body flex flex-1 flex-col px-4 max-sm:px-3 pt-0 max-sm:pt-2.5 pb-3.5 max-sm:pb-3">

        {/* Human-readable highlights */}
        <div className="grid grid-cols-2 gap-1.5 w-full">
          <div
            style={{ backgroundColor: fuelMeta.bg }}
            className="min-w-0 rounded-[8px] px-2 py-1.5 max-sm:py-1 flex flex-col max-sm:flex-row max-sm:items-center gap-0.5 max-sm:gap-1 items-start"
          >
            <div className="flex items-center gap-1 text-[#6B6E76] max-w-full">
              <Leaf size={11} className="shrink-0 max-[380px]:hidden" />
              <span className="text-[10px] font-semibold leading-none truncate max-sm:sr-only">
                Kraftstoffeffizienz
              </span>
            </div>
            <span className="min-w-0 text-[10px] max-sm:text-[10.5px] max-[380px]:text-[10px] font-bold leading-tight max-w-full [overflow-wrap:anywhere]" style={{ color: fuelMeta.color }}>
              {fuelMeta.textDE}
            </span>
          </div>
          <div
            style={{ backgroundColor: wetMeta.bg }}
            className="min-w-0 rounded-[8px] px-2 py-1.5 max-sm:py-1 flex flex-col max-sm:flex-row max-sm:items-center gap-0.5 max-sm:gap-1 items-start"
          >
            <div className="flex gap-1 items-center text-[#6B6E76] max-w-full">
              <CloudRain size={11} className="shrink-0 max-[380px]:hidden" />
              <span className="text-[10px] font-semibold leading-none truncate max-sm:sr-only">
                Nasshaftung
              </span>
            </div>
            <span className="min-w-0 text-[10px] max-sm:text-[10.5px] max-[380px]:text-[10px] font-bold leading-tight max-w-full [overflow-wrap:anywhere]" style={{ color: wetMeta.color }}>
              {wetMeta.textDE}
            </span>
          </div>
        </div>

        {/* Best price: shop, price and shipping, then straight to the shop */}
        <div className="mt-auto pt-3 max-sm:pt-2">
          <div className="flex items-center flex-wrap justify-between gap-x-2 gap-y-1">
            <span className="shrink-0 text-[12px] font-semibold font-secondary leading-none text-[#1F7A3A]">Bester Preis</span>
            <PriceSparkline
              points={price_trend?.points}
              current={toMoneyNumber(cheapest_offer) ?? toMoneyNumber(search_price)}
              className="shrink-0"
              width={56}
              height={16}
            />
          </div>
          <span className="mt-1 flex items-baseline gap-2 whitespace-nowrap">
            <span className="text-[24px] font-semibold font-primary text-[#16171A] leading-none tabular-nums">
              {formatEuro(best?.price ?? cheapest_offer)}
            </span>
            {!singlePrice && (
              <span style={{ textDecoration: 'line-through' }} className="text-[13px] font-secondary text-[#6B6E76] tabular-nums">
                {formatEuro(expensive_offer)}
              </span>
            )}
          </span>
          {best ? (
            <span className="mt-1 flex flex-wrap justify-between gap-x-2 text-[12px] font-secondary leading-[16px] text-[#404042]">
              <span className="font-semibold text-[#16171A]">{best.vendor}</span>
              <span>{shippingLabel(best.delivery_cost)}</span>
            </span>
          ) : null}
          {/* Three cheapest shops: one row, three columns, on phones too */}
          {shown.length > 0 && (
            <ul className="competitor-product-lists mt-2.5 grid grid-cols-3 gap-1.5 max-sm:mt-2">
              {shown.map((item, i) => (
                <li key={item.vendor_id || item.vendor} className="min-w-0">
                  <VendorExitLink
                    {...exit(item, 'Direkt zum Angebot')}
                    className={`flex h-full w-full flex-col items-center rounded-[10px] border px-0.5 py-1.5 text-center font-secondary transition-colors hover:border-primary-100 ${
                      i === 0 ? 'border-[#1F7A3A] bg-[#F1F9F3]' : 'border-[#E4E7EE] bg-mono-0'
                    }`}
                  >
                    <span className={`flex h-[24px] items-center text-[10px] font-semibold leading-[12px] ${item.spot && !PLACE.slice(1).includes(item.spot) ? 'text-[#1F7A3A]' : 'text-[#5A5B61]'}`}>
                      {(item as { in_stock?: boolean }).in_stock === false ? 'Nicht lieferbar' : SPOT_LABEL[item.spot || PLACE[i]]}
                    </span>
                    <span className="flex min-h-[28px] max-w-full items-center text-[11px] font-medium leading-[14px] text-[#404042]" style={{ hyphens: 'manual' }}>
                      {shopLabel(item.vendor)}
                    </span>
                    <span className={`mt-1 whitespace-nowrap text-[14px] font-bold leading-[1.2] tabular-nums tracking-[-0.02em] ${i === 0 ? 'text-[#1F7A3A]' : 'text-[#16171A]'}`}>
                      {formatEuro(item.price)}
                    </span>
                    <span className="mt-1 text-[10px] leading-[12px] text-[#5A5B61]">{shippingLabel(item.delivery_cost)}</span>
                  </VendorExitLink>
                </li>
              ))}
            </ul>
          )}
          {/* One more shop with its own true reason: fastest, best total or close to the best price */}
          {extra && SPOT_LABEL[extra.spot || ''] ? (
            <VendorExitLink
              {...exit(extra, 'Direkt zum Angebot')}
              className="mt-1.5 block w-full rounded-[10px] bg-[#F2F5FF] px-2.5 py-1.5 font-secondary transition-colors hover:bg-[#E6ECFF]"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 text-left text-[11px] font-semibold leading-[15px] text-[#2F4FD8]">
                  {extra.spot === 'fastest' && days(extra) ? `Schnellste: ${days(extra)}` : SPOT_LABEL[extra.spot || '']}
                </span>
                <span className="shrink-0 text-[13px] font-bold leading-[15px] tabular-nums text-[#16171A]">{formatEuro(extra.price)}</span>
              </span>
              <span className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 text-[11px] leading-[14px]">
                <span className="font-medium text-[#16171A]">{extra.vendor}</span>
                <span className="text-[10px] text-[#5A5B61]">{shippingLabel(extra.delivery_cost)}</span>
              </span>
            </VendorExitLink>
          ) : null}
        </div>

        <div className="pt-2.5 max-sm:pt-2 flex flex-col gap-2">
          {best ? (
            <VendorExitLink
              {...exit(best, 'Zum besten Preis')}
              className="w-full flex items-center justify-center rounded-[10px] bg-primary-100 py-[11px] max-sm:py-3 px-4 text-[14px] whitespace-nowrap font-semibold font-secondary !text-mono-0 transition hover:opacity-90"
            >
              Zum besten Preis
            </VendorExitLink>
          ) : null}
          <div className="flex gap-2">
            <Link
              href={`/produkte/${slug}`}
              className="min-w-0 flex-1 flex items-center justify-center rounded-[10px] border border-[#C9D6FC] py-2 max-sm:py-2.5 px-2 text-[13px] whitespace-nowrap font-semibold font-secondary text-primary-100 transition-colors hover:bg-[#F5F7FB]"
            >
              {offerCount > 1 ? `Alle ${offerCount} Angebote` : 'Details ansehen'}
            </Link>
            {showCompareButton && (
              <button
                type="button"
                onClick={handleCompare}
                aria-pressed={Boolean(isAlreadyCompared)}
                className={`shrink-0 rounded-[10px] border border-[#E4E7EE] px-2.5 text-[12px] font-medium font-secondary cursor-pointer transition-colors hover:bg-[#F5F7FB] ${isAlreadyCompared ? 'text-[#1F7A3A]' : 'text-[#404042]'}`}
              >
                {isAlreadyCompared ? '✔ Im Vergleich' : '+ Vergleich'}
              </button>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};

export default ProductCard;
