import { useState } from 'react';
import { BookOpen, Calendar, CheckCircle2, FileText, MapPin } from 'lucide-react';
import {
  LANGUAGE_LABELS,
  type BookItem,
  type EducationalResource,
  type SeminarItem,
  type ServiceCategory,
} from '../models/nsangizaModels';
import type { TranslationPack } from '../models/translations';
import { formatRwf } from '../viewmodels/filters';
import { Reveal } from './components/Reveal';
import { SafeImage } from './components/SafeImage';
import { ShareButton } from './components/ShareButton';

interface LearningHubViewProps {
  t: TranslationPack;
  activeTab: 'articles' | 'seminars' | 'books';
  onChangeTab: (tab: 'articles' | 'seminars' | 'books') => void;
  resources: EducationalResource[];
  seminars: SeminarItem[];
  books: BookItem[];
  seminarRegistrations: string[];
  onToggleSeminar: (seminarId: string) => void;
  onSelectResource: (res: EducationalResource) => void;
}

export function LearningHubView({
  t,
  activeTab,
  onChangeTab,
  resources,
  seminars,
  books,
  seminarRegistrations,
  onToggleSeminar,
  onSelectResource,
}: LearningHubViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ServiceCategory>(
    'ALL'
  );

  const visibleResources = resources.filter(
    (r) => categoryFilter === 'ALL' || r.category === categoryFilter
  );
  const visibleSeminars = seminars.filter(
    (s) => categoryFilter === 'ALL' || s.category === categoryFilter
  );
  const visibleBooks = books.filter(
    (b) => categoryFilter === 'ALL' || b.category === categoryFilter
  );

  return (
    <div className="bg-white">
      <section className="bg-[#e8f8e8] py-14 sm:py-16">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
          <h1 className="text-[clamp(2.2rem,4vw,3.3rem)] font-normal text-[#0d210b]">
            Learning, Seminars &amp; Books
          </h1>
          <p className="mt-3 max-w-[660px] text-[15px] leading-[1.65] text-[#283e26]">
            {t.educationalDisclaimer}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            {/* Functional Segmented Tab Control */}
            <div
              role="tablist"
              aria-label="Learning hub sections"
              className="flex max-w-full flex-wrap items-center gap-1 rounded-[8px] bg-white p-1 shadow-sm"
            >
              {(
                [
                  ['articles', 'Articles & Guides', FileText],
                  ['seminars', 'Seminars', Calendar],
                  ['books', 'Books', BookOpen],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => onChangeTab(id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[6px] px-3 py-2 text-[13px] font-medium transition-colors sm:px-4 sm:text-[14px] ${
                    activeTab === id
                      ? 'bg-[#173812] text-white'
                      : 'text-[#283e26] hover:bg-[#f2faf1]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>

            <div className="flex max-w-full flex-wrap items-center gap-1 rounded-[8px] bg-white/80 p-1">
              {(
                [
                  ['ALL', 'All Topics'],
                  ['MENTAL_HEALTH', 'Mental Health'],
                  ['BUSINESS_ADVISORY', 'Business'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setCategoryFilter(val)}
                  className={`cursor-pointer whitespace-nowrap rounded-[5px] px-2.5 py-1.5 text-[12.5px] font-medium transition-colors sm:px-3 sm:text-[13px] ${
                    categoryFilter === val
                      ? 'bg-[#5db14d] text-white'
                      : 'text-[#283e26] hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-5 py-16 sm:px-8">
        {activeTab === 'articles' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {visibleResources.map((article, idx) => (
              <Reveal key={article.id} variant="fade-up" delayMs={idx * 70}>
                <article
                  onClick={() => onSelectResource(article)}
                  className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-bl-[44px] border border-[#e3efe2] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="aspect-[16/9] overflow-hidden bg-[#dcefd9]">
                    <SafeImage
                      src={article.imageUrl}
                      alt={article.imageAlt}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      fallbackLabel={article.title}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-7">
                    <p className="text-[12px] font-medium text-[#458f38]">
                      {article.topic} · {LANGUAGE_LABELS[article.language]} ·{' '}
                      {article.readTime}
                    </p>
                    <h2 className="mt-2 text-[22px] font-medium leading-[1.3] text-[#0d210b] group-hover:text-[#5db14d]">
                      {article.title}
                    </h2>
                    <p className="mt-2.5 flex-1 text-[14px] leading-[1.7] text-[#4a5e48]">
                      {article.excerpt}
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <p className="text-[14px] font-medium text-[#173812] underline decoration-[#5db14d] decoration-2 underline-offset-4">
                        Read educational note
                      </p>
                      <ShareButton
                        compact
                        payload={{
                          kind: 'resource',
                          id: article.id,
                          title: article.title,
                          description: article.excerpt,
                          imageUrl: article.imageUrl,
                        }}
                      />
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}

        {activeTab === 'seminars' && (
          <div className="space-y-6">
            {visibleSeminars.map((seminar, idx) => {
              const registered = seminarRegistrations.includes(seminar.id);
              return (
                <Reveal key={seminar.id} variant="fade-up" delayMs={idx * 70}>
                  <article className="flex flex-col justify-between gap-6 rounded-bl-[40px] border border-[#e3efe2] bg-[#f7fcf6] p-7 sm:flex-row sm:items-center sm:p-8">
                    <div className="max-w-[660px]">
                      <p className="text-[12px] font-medium text-[#458f38]">
                        {seminar.category === 'MENTAL_HEALTH'
                          ? 'Mental Health'
                          : 'Business Development'}{' '}
                        · {seminar.format === 'ONLINE' ? 'Online' : 'In-person'} ·{' '}
                        <span className="tabular-nums">
                          {formatRwf(seminar.priceRwf)}
                        </span>
                      </p>
                      <h2 className="mt-1.5 text-[22px] font-semibold text-[#0d210b]">
                        {seminar.title}
                      </h2>
                      <p className="mt-2 text-[14px] leading-[1.65] text-[#3a4f38]">
                        {seminar.description}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#4a5e48]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                          {seminar.date} · {seminar.time}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                          {seminar.location}
                        </span>
                        <span className="tabular-nums">
                          {seminar.registeredCount} / {seminar.capacity} registered
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <ShareButton
                        payload={{
                          kind: 'seminar',
                          id: seminar.id,
                          title: seminar.title,
                          description: seminar.description,
                          imageUrl: '/og-image.jpg',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => onToggleSeminar(seminar.id)}
                        className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-[4px] px-6 py-3 text-[14px] font-medium transition-colors ${
                          registered
                            ? 'border border-[#5db14d] bg-white text-[#173812] hover:bg-[#e8f8e8]'
                            : 'bg-[#173812] text-white hover:bg-[#102a0c]'
                        }`}
                      >
                        {registered && (
                          <CheckCircle2 className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                        )}
                        {registered ? 'Registered (Cancel)' : 'Register'}
                      </button>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}

        {activeTab === 'books' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {visibleBooks.map((book, idx) => (
              <Reveal key={book.id} variant="fade-up" delayMs={idx * 70}>
                <article className="flex h-full flex-col overflow-hidden rounded-bl-[44px] border border-[#e3efe2] bg-white">
                  <div className="aspect-[4/3] overflow-hidden bg-[#dcefd9]">
                    <SafeImage
                      src={book.imageUrl}
                      alt={book.imageAlt}
                      className="h-full w-full object-cover"
                      fallbackLabel={book.title}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-[12px] font-medium text-[#458f38]">
                      {book.category === 'MENTAL_HEALTH' ? 'Wellbeing' : 'Business'} ·{' '}
                      {LANGUAGE_LABELS[book.language]} · {book.pages} pages
                    </p>
                    <h2 className="mt-1.5 text-[19px] font-semibold text-[#0d210b]">
                      {book.title}
                    </h2>
                    <p className="text-[13px] text-[#4a5e48]">{book.author}</p>
                    <p className="mt-3 flex-1 text-[14px] leading-[1.65] text-[#3a4f38]">
                      {book.summary}
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#ebf3ea] pt-4">
                      <p className="text-[13.5px] font-semibold tabular-nums text-[#173812]">
                        {formatRwf(book.priceRwf)}
                      </p>
                      <ShareButton
                        compact
                        payload={{
                          kind: 'book',
                          id: book.id,
                          title: book.title,
                          description: book.summary,
                          imageUrl: book.imageUrl,
                        }}
                      />
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
