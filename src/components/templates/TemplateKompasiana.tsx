'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
    Home,
    Flame,
    Clock,
    Sparkles,
    ChevronRight,
    ChevronLeft,
    Search,
    Calendar,
    Folder,
    TrendingUp,
    Bookmark,
} from 'lucide-react'
import AdRenderer from '@/components/news/AdRenderer'
import { Pagination } from '@/components/ui/Pagination'
import { BreakingNewsTicker } from '@/components/layout/BreakingNewsTicker'

interface TemplateKompasianaProps {
    banners: any[]
    latestArticles: any[]
    categoriesWithNews: any[]
    breakingNews: any[]
    feedAds: any[]
    latestGridNews: any[]
    totalLatestNews: number
    trendingNews: any[]
    currentPage: number
    totalPages: number
    sidebarAds: any[]
}

function relativeTime(dateStr?: string) {
    if (!dateStr) return ''
    try {
        return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: idLocale })
    } catch {
        return ''
    }
}

export default function TemplateKompasiana({
    banners,
    latestArticles,
    categoriesWithNews,
    breakingNews,
    feedAds,
    latestGridNews,
    trendingNews,
    currentPage,
    totalPages,
    sidebarAds,
}: TemplateKompasianaProps) {
    const [activeTab, setActiveTab] = useState<'top' | 'latest' | 'trending'>('top')
    const spotlightRef = useRef<HTMLDivElement>(null)

    const spotlightItems = (latestArticles || []).slice(0, 8)
    const activeFeed =
        activeTab === 'trending'
            ? trendingNews || []
            : activeTab === 'latest'
              ? latestGridNews || []
              : (latestGridNews && latestGridNews.length > 0 ? latestGridNews : latestArticles) || []

    const scrollSpotlight = (dir: 'left' | 'right') => {
        if (!spotlightRef.current) return
        const delta = dir === 'left' ? -280 : 280
        spotlightRef.current.scrollBy({ left: delta, behavior: 'smooth' })
    }

    return (
        <div className="bg-[#f4f6f9] min-h-screen pb-12">
            {/* Breaking News Ticker */}
            {breakingNews && breakingNews.length > 0 && (
                <div className="bg-white border-b border-gray-200">
                    <div className="max-w-[1200px] mx-auto px-3 sm:px-6">
                        <BreakingNewsTicker
                            news={breakingNews
                                .map((b: any) => (typeof b === 'string' ? b : b?.title))
                                .filter(Boolean)}
                        />
                    </div>
                </div>
            )}

            {/* Mobile Horizontal Category Pills (hidden on lg+) */}
            <div className="lg:hidden bg-white border-b border-gray-200 sticky top-[60px] z-30">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-3 py-2.5">
                    <Link
                        href="/"
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#0077b6] text-white shadow-sm"
                    >
                        <Home className="w-3.5 h-3.5" />
                        Home
                    </Link>
                    <Link
                        href="/indeks"
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200"
                    >
                        <Calendar className="w-3.5 h-3.5" />
                        Indeks
                    </Link>
                    {(categoriesWithNews || []).map((cat) => (
                        <Link
                            key={cat.id}
                            href={`/category/${cat.slug}`}
                            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 whitespace-nowrap"
                        >
                            {cat.name}
                        </Link>
                    ))}
                </div>
            </div>

            {/* Main 3-Column Kompasiana Container */}
            <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-4 lg:pt-6">
                <div className="flex flex-col lg:flex-row gap-5 items-start">
                    {/* LEFT SIDEBAR (Desktop Only) */}
                    <aside className="hidden lg:block w-[220px] shrink-0 sticky top-20 space-y-4">
                        <div className="bg-white rounded-xl border border-gray-200/80 p-2.5 shadow-sm space-y-1">
                            <Link
                                href="/"
                                className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#e8f3fb] text-[#0077b6] font-bold text-sm"
                            >
                                <Home className="w-4 h-4" />
                                Home
                            </Link>
                            <Link
                                href="/indeks"
                                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition-colors"
                            >
                                <Calendar className="w-4 h-4 text-gray-500" />
                                Indeks Berita
                            </Link>
                            <Link
                                href="/search"
                                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition-colors"
                            >
                                <Search className="w-4 h-4 text-gray-500" />
                                Cari Berita
                            </Link>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200/80 p-3 shadow-sm">
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 px-2 mb-2">
                                Kategori
                            </p>
                            <nav className="space-y-0.5">
                                {(categoriesWithNews || []).map((cat) => (
                                    <Link
                                        key={cat.id}
                                        href={`/category/${cat.slug}`}
                                        className="flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium text-gray-700 hover:bg-gray-50 hover:text-[#0077b6] transition-colors group"
                                    >
                                        <span className="flex items-center gap-2.5 truncate">
                                            <span
                                                className="w-2 h-2 rounded-full shrink-0"
                                                style={{ backgroundColor: cat.bg_color || '#0077b6' }}
                                            />
                                            <span className="truncate">{cat.name}</span>
                                        </span>
                                        <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#0077b6] shrink-0" />
                                    </Link>
                                ))}
                            </nav>
                        </div>
                    </aside>

                    {/* CENTER MAIN COLUMN */}
                    <main className="flex-1 min-w-0 w-full space-y-5">
                        {/* Spotlight Section */}
                        {spotlightItems.length > 0 && (
                            <section className="bg-white rounded-2xl border border-gray-200/80 p-3.5 sm:p-4 shadow-sm">
                                <div className="flex items-center justify-between mb-3">
                                    <Link
                                        href="/indeks"
                                        className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-gray-900 hover:text-[#0077b6] transition-colors"
                                    >
                                        Spotlight
                                        <ChevronRight className="w-4 h-4 text-gray-400" />
                                    </Link>
                                    <div className="hidden sm:flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => scrollSpotlight('left')}
                                            aria-label="Geser Kiri"
                                            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => scrollSpotlight('right')}
                                            aria-label="Geser Kanan"
                                            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
                                        >
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <div
                                    ref={spotlightRef}
                                    className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
                                >
                                    {spotlightItems.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={`/news/${item.slug}`}
                                            className="group relative shrink-0 w-[165px] sm:w-[175px] aspect-[3/4] rounded-xl overflow-hidden bg-gray-900 snap-start shadow-sm"
                                        >
                                            {item.featured_image ? (
                                                <Image
                                                    src={item.featured_image}
                                                    alt={item.title}
                                                    fill
                                                    sizes="180px"
                                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-900" />
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                                            <div className="absolute inset-x-0 bottom-0 p-3 space-y-1.5">
                                                <div className="flex items-center gap-1.5">
                                                    <span
                                                        className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold text-white truncate max-w-[110px]"
                                                        style={{
                                                            backgroundColor:
                                                                item.categories?.bg_color || '#0077b6',
                                                        }}
                                                    >
                                                        {item.categories?.name || 'Berita'}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-white/75 font-medium">
                                                    {relativeTime(item.created_at)}
                                                </p>
                                                <h3 className="text-[13px] font-bold text-white leading-snug line-clamp-3 group-hover:underline">
                                                    {item.title}
                                                </h3>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Optional Banner Slider */}
                        {banners && banners.length > 0 && (
                            <div className="bg-white rounded-2xl border border-gray-200/80 p-3 shadow-sm overflow-hidden">
                                <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x">
                                    {banners.map((b) => (
                                        <a
                                            key={b.id}
                                            href={b.link_url || '#'}
                                            target={b.link_url ? '_blank' : undefined}
                                            rel="noopener noreferrer"
                                            className="relative shrink-0 w-full aspect-[16/5] rounded-xl overflow-hidden snap-start bg-gray-100"
                                        >
                                            {b.image_url && (
                                                <Image
                                                    src={b.image_url}
                                                    alt={b.title || 'Banner'}
                                                    fill
                                                    className="object-cover"
                                                />
                                            )}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Feed Filter Tabs */}
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                            <button
                                type="button"
                                onClick={() => setActiveTab('top')}
                                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all shrink-0 border ${
                                    activeTab === 'top'
                                        ? 'bg-[#e8f3fb] text-[#0077b6] border-[#0077b6]/30 shadow-sm'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                Top Berita
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('trending')}
                                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all shrink-0 border ${
                                    activeTab === 'trending'
                                        ? 'bg-[#e8f3fb] text-[#0077b6] border-[#0077b6]/30 shadow-sm'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                }`}
                            >
                                <Flame className="w-3.5 h-3.5" />
                                Terpopuler
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('latest')}
                                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all shrink-0 border ${
                                    activeTab === 'latest'
                                        ? 'bg-[#e8f3fb] text-[#0077b6] border-[#0077b6]/30 shadow-sm'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                }`}
                            >
                                <Clock className="w-3.5 h-3.5" />
                                Terbaru
                            </button>
                        </div>

                        {/* Feed Cards */}
                        <div className="space-y-4">
                            {activeFeed.map((article: any, idx: number) => {
                                const adAfter =
                                    feedAds && feedAds.length > 0 && idx > 0 && idx % 4 === 0
                                        ? feedAds[(Math.floor(idx / 4) - 1) % feedAds.length]
                                        : null

                                return (
                                    <div key={article.id} className="space-y-4">
                                        <article className="bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
                                            {/* Card Meta Header */}
                                            <div className="flex items-center justify-between gap-2 mb-2.5">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div
                                                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0"
                                                        style={{
                                                            backgroundColor:
                                                                article.categories?.bg_color || '#0077b6',
                                                        }}
                                                    >
                                                        {(article.categories?.name || 'N').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-[#0077b6] truncate">
                                                            {article.categories?.name || 'Berita'}
                                                        </p>
                                                        <p className="text-[11px] text-gray-400">
                                                            {relativeTime(article.created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Link
                                                    href={`/news/${article.slug}`}
                                                    className="text-gray-400 hover:text-[#0077b6] p-1"
                                                    aria-label="Baca Artikel"
                                                >
                                                    <Bookmark className="w-4 h-4" />
                                                </Link>
                                            </div>

                                            {/* Title & Excerpt */}
                                            <Link href={`/news/${article.slug}`} className="block group space-y-2">
                                                <h2 className="text-base sm:text-xl font-extrabold text-gray-900 leading-snug group-hover:text-[#0077b6] transition-colors">
                                                    {article.title}
                                                </h2>
                                                {article.excerpt && (
                                                    <p className="text-xs sm:text-sm text-gray-600 line-clamp-2 leading-relaxed">
                                                        {article.excerpt}
                                                    </p>
                                                )}

                                                {/* Featured Image */}
                                                {article.featured_image && (
                                                    <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-gray-100 mt-3">
                                                        <Image
                                                            src={article.featured_image}
                                                            alt={article.title}
                                                            fill
                                                            sizes="(max-width: 768px) 100vw, 640px"
                                                            className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
                                                        />
                                                    </div>
                                                )}
                                            </Link>

                                            {/* Card Footer */}
                                            <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100 text-xs text-gray-500">
                                                <span className="font-medium">
                                                    {article.is_premium ? '⭐ Pilihan Redaksi' : 'Berita Terpercaya'}
                                                </span>
                                                <Link
                                                    href={`/news/${article.slug}`}
                                                    className="font-bold text-[#0077b6] hover:underline inline-flex items-center gap-1"
                                                >
                                                    Baca selengkapnya
                                                    <ChevronRight className="w-3.5 h-3.5" />
                                                </Link>
                                            </div>
                                        </article>

                                        {adAfter && (
                                            <div className="bg-white rounded-2xl border border-gray-200/80 p-3 shadow-sm">
                                                <AdRenderer ad={adAfter} />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>

                        {/* Pagination */}
                        {activeTab !== 'trending' && totalPages > 1 && (
                            <div className="pt-2">
                                <Pagination currentPage={currentPage} totalPages={totalPages} baseUrl="/" />
                            </div>
                        )}
                    </main>

                    {/* RIGHT SIDEBAR */}
                    <aside className="w-full lg:w-[300px] shrink-0 space-y-5 lg:sticky lg:top-20">
                        {/* Sidebar Ads */}
                        {sidebarAds && sidebarAds.length > 0 && (
                            <div className="space-y-4">
                                {sidebarAds.map((ad) => (
                                    <div
                                        key={ad.id}
                                        className="bg-white rounded-2xl border border-gray-200/80 p-2.5 shadow-sm overflow-hidden"
                                    >
                                        <AdRenderer ad={ad} />
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Terpopuler / Favorit Widget */}
                        {trendingNews && trendingNews.length > 0 && (
                            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm">
                                <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-gray-100">
                                    <TrendingUp className="w-4 h-4 text-[#0077b6]" />
                                    <h3 className="text-base font-extrabold text-gray-900">
                                        Terpopuler Minggu Ini
                                    </h3>
                                </div>
                                <div className="space-y-3.5">
                                    {trendingNews.slice(0, 6).map((item, idx) => (
                                        <Link
                                            key={item.id}
                                            href={`/news/${item.slug}`}
                                            className="flex items-start gap-3 group"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-[#e8f3fb] text-[#0077b6] font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                                {idx + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[11px] font-bold text-[#0077b6] truncate">
                                                    {item.categories?.name || 'Berita'}
                                                </p>
                                                <h4 className="text-[13px] font-bold text-gray-800 leading-snug line-clamp-2 group-hover:text-[#0077b6] transition-colors">
                                                    {item.title}
                                                </h4>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Quick Category Picks */}
                        {categoriesWithNews && categoriesWithNews.length > 0 && (
                            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm">
                                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                                    <Folder className="w-4 h-4 text-[#0077b6]" />
                                    <h3 className="text-sm font-extrabold text-gray-900">Rubrik Pilihan</h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {categoriesWithNews.map((cat) => (
                                        <Link
                                            key={cat.id}
                                            href={`/category/${cat.slug}`}
                                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-[#e8f3fb] hover:text-[#0077b6] transition-colors"
                                        >
                                            {cat.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </div>
    )
}
