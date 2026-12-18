
'use client';
import { CircleDot } from 'lucide-react';

import { usePathname } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useGetWishlistCountQuery } from '@/store/api/wishlistApi';
import { FaRegSnowflake } from 'react-icons/fa';
import { IoMdSunny } from 'react-icons/io';
import { FaBars } from 'react-icons/fa';
import { RiCloseLargeLine } from 'react-icons/ri';
import GlobalSearch from '@/components/elements/search/globalSearch';


/* ------------------------------------------
   TYPES
-------------------------------------------*/

// Local blog category structure
interface BlogCategoryItem {
  id: number;
  name: string;
  slug: string;
}

interface BlogCategoryGroup {
  name: string;
  slug: string;
  sub: BlogCategoryItem[];
}

type BlogCategoryStructure = Record<string, BlogCategoryGroup>;

/* ------------------------------------------
   HEADER COMPONENT
-------------------------------------------*/

export default function Header() {
  const { data = { count: 0 }, isLoading } = useGetWishlistCountQuery();
  const pathname = usePathname();
  // const searchParams = useSearchParams();

  // const activeCategory = searchParams?.get('kategorie');

  const isActive = (cat: string) =>
    pathname === `/${cat.toLowerCase()}` ||
    (pathname === '/produkte' && activeCategory === cat);

  /* PRODUCT CATEGORIES */
  const shopCategories = [
    {
      name: 'Sommerreifen',
      href: '/sommerreifen',
      icon: <IoMdSunny className="!fill-[#e9d435] text-lg" />,
    },
    {
      name: 'Winterreifen',
      href: '/winterreifen',
      icon: <FaRegSnowflake className="!fill-[#88cdff] text-lg" />,
    },
    {
      name: 'Ganzjahresreifen',
      href: '/ganzjahresreifen',
      icon: (
        <Image
          src={'/images/icons/icon-reifen-com-ico-season-allyear-color.svg'}
          width={18}
          height={18}
          alt="all-season"
        />
      ),
    },
    {
      name: 'Felgen',
      href: '/felgen',
      icon: <CircleDot className="text-[#5B6170]" size={17} strokeWidth={2.4} />,
    },
  ];

  /* ------------------------------------------
     LOAD WP BLOG CATEGORIES
  -------------------------------------------*/

  const [blogCategories, setBlogCategories] = useState<BlogCategoryStructure>(
    {}
  );
  const [catLoading, setCatLoading] = useState(true);

  // Blog categories come from our own API route (server-side, cached), so
  // the browser never calls wp.reifexa.de directly (CORS errors) and the
  // request waits until the page is idle instead of competing with the LCP.
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch('/api/blog-categories')
        .then(r => (r.ok ? r.json() : {}))
        .then((data: BlogCategoryStructure) => {
          if (!cancelled) setBlogCategories(data || {});
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setCatLoading(false);
        });
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
    };
    const id = w.requestIdleCallback
      ? w.requestIdleCallback(load, { timeout: 3000 })
      : window.setTimeout(load, 1500);
    return () => {
      cancelled = true;
      if (!w.requestIdleCallback) window.clearTimeout(id);
    };
  }, []);

  const COLUMN_SIZE = 7;

  /* ------------------------------------------
     STATE (Mobile + Desktop)
  -------------------------------------------*/

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMegaDesktop, setOpenMegaDesktop] = useState<string | null>(null);

  const mobilePages = [
    { name: 'Blog', href: '/artikel' },
    { name: 'Reifenpreisvergleich', href: '/reifenpreisvergleich' },
    { name: 'Reifengrößenrechner', href: '/reifengroessen-rechner' },
    { name: 'Felgenrechner', href: '/felgenrechner' },
    { name: 'Auto-API', href: '/auto-api' },
  ];

  const socials = [
    { href: 'https://facebook.com/reifexa.de', src: '/images/facebook-icon.png', label: 'Facebook' },
    { href: 'https://www.instagram.com/reifexa.de', src: '/images/instagram-icon.png', label: 'Instagram' },
    { href: 'https://www.tiktok.com/@reifexa', src: '/images/tiktok.webp', label: 'TikTok' },
    { href: 'https://www.youtube.com/@ReifexaDE', src: '/images/youtube.webp', label: 'YouTube' },
  ];

  /* ------------------------------------------
     RENDER
  -------------------------------------------*/
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setActiveCategory(params.get('kategorie'));
    }
  }, [pathname]); // update on route change

  if (pathname?.startsWith('/ops')) return null;

  return (
    <header className="bg-white relative z-[999]">
      {/* ============================
          TOP HEADER
      ============================= */}
      <div className="border-b border-gray-200 pt-4 pb-5">
        <div className="custom-container flex items-center justify-between">
          {/* LOGO + PRODUCT CATEGORY NAV */}
          <div className="logo-section flex items-center gap-8 max-sm:justify-center max-sm:pt-1">
            <Link href="/" className="shrink-0 text-2xl font-bold text-mono-100">
              {/* LCP candidate: preloaded, small file, real aspect ratio (480×183) */}
              <Image
                priority
                width={480}
                height={183}
                sizes="155px"
                className="h-[59px] w-auto min-w-[155px]"
                src="/images/reifexa_de_logo_sm.png"
                alt="reifexa de brand logo"
              />
            </Link>

            {/* PRODUCT CATEGORIES (DESKTOP) */}
            <nav className="nav-section hidden lg:block px-[6px] border !border-secondary-100/20 rounded-full">
              <ul className="flex items-center gap-0">
                {shopCategories.map(({ name, href, icon }) => (
                  // "Felgen" only where the bar has room; below xl it is in the menu/footer/homepage
                  <li key={name} className={href === '/felgen' ? 'hidden xl:block' : undefined}>
                    <Link
                      href={href}
                      className={`flex items-center gap-2 text-[14px] capitalize px-[18px] py-3 transition
                      ${
                        isActive(name)
                          ? 'text-primary-100 font-medium'
                          : 'text-[#404042] hover:text-primary-100'
                      }`}
                    >
                      {icon}
                      <span>{name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* RIGHT SIDE — SEARCH + FAVORITES + MOBILE MENU */}
          <div className="global-search lg:w-full max-w-[420px] flex items-center gap-4">
            <div className="hidden lg:block w-full">
              <GlobalSearch />
            </div>

            <div className="header-action-comp">
              <ul className="flex items-center gap-4">
                {/* FAVORITES */}
                <li className="border relative rounded-full border-secondary-100/40 h-10 w-10 flex items-center justify-center">
                  <Link href="/favoriten" className="flex p-[6px]">
                    <Image
                      src="/images/icons/heart.svg"
                      alt="Favoriten"
                      width={24}
                      height={24}
                      className="w-6 h-auto"
                    />
                    {!isLoading && data?.count > 0 && (
                      <span className="count-number absolute -top-1 -right-1 text-[10px] w-[18px] h-[18px] rounded-full text-white bg-[#FF3333] flex items-center justify-center">
                        {data?.count ?? 0}
                      </span>
                    )}
                  </Link>
                </li>

                {/* MOBILE NAV TRIGGER */}
                <li className="lg:hidden">
                  <button
                    type="button"
                    aria-label="Menü öffnen"
                    aria-expanded={mobileOpen}
                    onClick={() => setMobileOpen(true)}
                    className="flex items-center justify-center h-10 w-10 border border-secondary-100/40 rounded-full"
                  >
                    <FaBars size={18} color="#404042" />
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ============================
          DESKTOP BLOG MEGA MENU
      ============================= */}
      <div className="hidden bg-primary-100 lg:block border-b border-primary-100 relative">
        <div className="custom-container">
          {catLoading ? (
            <p className="py-4 text-sm text-gray-400">
              Kategorien werden geladen…
            </p>
          ) : (
            <ul className="flex gap-8">
              {Object.keys(blogCategories).map(parentSlug => {
                const parent = blogCategories[parentSlug];

                return (
                  <li
                    key={parentSlug}
                    onMouseEnter={() => setOpenMegaDesktop(parentSlug)}
                    onMouseLeave={() => setOpenMegaDesktop(null)}
                    className="uppercase tracking-[2px] text-[14px] py-4 text-white cursor-pointer hover:text-secondary-100"
                  >
                    {parent.name}

                    {/* MEGA MENU */}
                    {openMegaDesktop === parentSlug && (
                      <div className="absolute left-0 top-[48px] w-full bg-white shadow-xl border-t border-gray-200 py-6 z-[9999]">
                        <div className="custom-container grid grid-cols-3 gap-8">
                          {Array.from({ length: 3 }).map((_, colIndex) => {
                            const start = colIndex * COLUMN_SIZE;
                            const items = parent.sub.slice(
                              start,
                              start + COLUMN_SIZE
                            );

                            return (
                              <div key={colIndex}>
                                <h4 className="font-semibold text-[12px] mb-2 text-gray-700">
                                  {parent.name}
                                </h4>

                                <ul>
                                  {items.map(item => (
                                    <li
                                      key={item.slug}
                                      className="border-b border-gray-200 py-2"
                                    >
                                      <Link
                                        href={`/artikel?kategorie=${parent.slug}&subkategorie=${item.slug}`}
                                        className="text-[12px] text-gray-600 hover:text-primary-100"
                                      >
                                        {item.name}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* ============================
          MOBILE MENU PANEL
      ============================= */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[99999] lg:hidden">
          {/* OVERLAY */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />

          {/* RIGHT PANEL */}
          <div className="absolute right-0 top-0 flex h-full w-[90%] max-w-[360px] flex-col bg-white shadow-xl animate-slideLeft">
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold">Menü</h3>
                <button type="button" aria-label="Menü schließen" onClick={() => setMobileOpen(false)}>
                  <RiCloseLargeLine size={20} />
                </button>
              </div>

              <div className="mb-6 block lg:hidden">
                <GlobalSearch />
              </div>

              <div className="mb-6">
                <h4 className="mb-3 text-[16px] font-semibold">
                  Produkte Kategorien
                </h4>
                <ul className="flex flex-col gap-2">
                  {shopCategories.map(cat => (
                    <li key={cat.name} className="border-b border-gray-300 py-2">
                      <Link
                        href={cat.href}
                        className="flex items-center gap-2 text-[15px] text-gray-700"
                        onClick={() => setMobileOpen(false)}
                      >
                        {cat.icon}
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <ul className="flex flex-col gap-2">
                {mobilePages.map(page => (
                  <li key={page.href} className="border-b border-gray-300 py-2">
                    <Link
                      href={page.href}
                      className="block text-[15px] text-gray-700"
                      onClick={() => setMobileOpen(false)}
                    >
                      {page.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-gray-200 px-6 py-4">
              <ul className="flex items-center gap-4">
                {socials.map(item => (
                  <li key={item.href}>
                    <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} className="block h-8 w-8">
                      <Image src={item.src} alt="" width={32} height={32} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
