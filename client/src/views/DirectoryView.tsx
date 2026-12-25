import { MapPin, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import {
  CONSULTATION_LABELS,
  LANGUAGE_LABELS,
  type ConsultationType,
  type LanguageCode,
  type ProfessionalProfile,
  type ServiceCategory,
} from '../models/nsangizaModels';
import { RWANDA_DISTRICTS_BY_PROVINCE } from '../models/rwandaLocations';
import {
  filterProfessionals,
  formatRwf,
  verificationLabel,
  type DirectoryFilterState,
} from '../viewmodels/filters';
import { Reveal } from './components/Reveal';
import { SafeImage } from './components/SafeImage';

interface DirectoryViewProps {
  professionals: ProfessionalProfile[];
  filters: DirectoryFilterState;
  onChangeFilters: (next: DirectoryFilterState) => void;
  onResetFilters: () => void;
  onSelectProfessional: (prof: ProfessionalProfile) => void;
  onBookProfessional: (prof: ProfessionalProfile) => void;
}

export function DirectoryView({
  professionals,
  filters,
  onChangeFilters,
  onResetFilters,
  onSelectProfessional,
  onBookProfessional,
}: DirectoryViewProps) {
  const results = filterProfessionals(professionals, filters);

  const patch = (partial: Partial<DirectoryFilterState>) =>
    onChangeFilters({ ...filters, ...partial });

  return (
    <div className="bg-white">
      <section className="bg-[#e8f8e8] py-14 sm:py-16">
        <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
          <h1 className="text-[clamp(2.2rem,4vw,3.3rem)] font-normal text-[#0d210b]">
            Professional Directory
          </h1>
          <p className="mt-3 max-w-[600px] text-[16px] leading-[1.65] text-[#283e26]">
            Search profiles by service category, district, language,
            consultation type, price, and category-specific verification status.
          </p>

          {/* Filter Toolbar */}
          <div className="mt-8 grid grid-cols-1 gap-3.5 rounded-[10px] bg-white p-5 shadow-[0_10px_30px_rgba(13,33,11,0.06)] sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b7059]"
                aria-hidden="true"
              />
              <label htmlFor="dir-search" className="sr-only">
                Search professionals
              </label>
              <input
                id="dir-search"
                type="text"
                value={filters.search}
                onChange={(e) => patch({ search: e.target.value })}
                placeholder="Name, specialisation, or district..."
                className="h-[42px] w-full rounded-[4px] border border-[#cfe2ce] pl-10 pr-3 text-[14px] focus:border-[#5db14d] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dir-category" className="sr-only">
                Service category
              </label>
              <select
                id="dir-category"
                value={filters.category}
                onChange={(e) =>
                  patch({ category: e.target.value as 'ALL' | ServiceCategory })
                }
                className="h-[42px] w-full rounded-[4px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
              >
                <option value="ALL">All Categories</option>
                <option value="MENTAL_HEALTH">Mental Health</option>
                <option value="BUSINESS_ADVISORY">Business Advisory</option>
              </select>
            </div>

            <div>
              <label htmlFor="dir-district" className="sr-only">
                District
              </label>
              <select
                id="dir-district"
                value={filters.city}
                onChange={(e) => patch({ city: e.target.value })}
                className="h-[42px] w-full rounded-[4px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
              >
                <option value="ALL">All 30 Districts</option>
                {RWANDA_DISTRICTS_BY_PROVINCE.map((group) => (
                  <optgroup key={group.province} label={group.province}>
                    {group.districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dir-lang" className="sr-only">
                Language
              </label>
              <select
                id="dir-lang"
                value={filters.language}
                onChange={(e) =>
                  patch({ language: e.target.value as 'ALL' | LanguageCode })
                }
                className="h-[42px] w-full rounded-[4px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
              >
                <option value="ALL">All Languages</option>
                {(['en', 'rw', 'fr'] as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dir-type" className="sr-only">
                Consultation type
              </label>
              <select
                id="dir-type"
                value={filters.consultationType}
                onChange={(e) =>
                  patch({
                    consultationType: e.target.value as 'ALL' | ConsultationType,
                  })
                }
                className="h-[42px] w-full rounded-[4px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
              >
                <option value="ALL">All Formats</option>
                {(['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'] as ConsultationType[]).map(
                  (ct) => (
                    <option key={ct} value={ct}>
                      {CONSULTATION_LABELS[ct]}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2 lg:col-span-6 pt-1 border-t border-[#ebf3ea]">
              <div className="flex flex-wrap items-center gap-5 text-[13px]">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[#173812]">
                  <input
                    type="checkbox"
                    checked={filters.verifiedOnly}
                    onChange={(e) => patch({ verifiedOnly: e.target.checked })}
                    className="h-4 w-4 accent-[#5db14d]"
                  />
                  Verified for selected category only
                </label>

                <label className="inline-flex items-center gap-2 text-[#324630]">
                  Max fee:
                  <select
                    aria-label="Maximum consultation fee"
                    value={filters.maxPriceRwf ?? ''}
                    onChange={(e) =>
                      patch({
                        maxPriceRwf: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="rounded-[4px] border border-[#cfe2ce] bg-white px-2.5 py-1 text-[13px]"
                  >
                    <option value="">Any</option>
                    <option value="20000">20,000 RWF</option>
                    <option value="25000">25,000 RWF</option>
                    <option value="30000">30,000 RWF</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#458f38] hover:text-[#173812]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset filters
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1220px] px-5 py-14 sm:px-8">
        <p className="text-[14px] text-[#4a5e48] tabular-nums">
          Showing {results.length} of {professionals.length} profiles
        </p>

        {results.length === 0 ? (
          <div className="mt-8 rounded-bl-[36px] border border-dashed border-[#c7dfc6] bg-[#f7fcf6] px-6 py-14 text-center">
            <p className="text-[17px] font-medium text-[#0d210b]">
              No professionals match your current filters
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 cursor-pointer rounded-[4px] bg-[#5db14d] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#4ea03f]"
            >
              Show All Professionals
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {results.map((prof, idx) => (
              <Reveal key={prof.id} variant="fade-up" delayMs={idx * 60} className="h-full">
                <article className="flex h-full flex-col overflow-hidden rounded-bl-[44px] border border-[#e3efe2] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(13,33,11,0.08)]">
                  <div className="aspect-[4/3] overflow-hidden bg-[#dcefd9]">
                    <SafeImage
                      src={prof.imageUrl}
                      alt={prof.name}
                      className="h-full w-full object-cover object-top"
                      fallbackLabel={prof.name}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="space-y-1 text-[12px]">
                      {prof.categories.includes('MENTAL_HEALTH') && (
                        <p
                          className={`flex items-center gap-1.5 font-medium ${
                            prof.mentalHealthVerification === 'VERIFIED'
                              ? 'text-[#3c8230]'
                              : 'text-amber-700'
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {verificationLabel('MENTAL_HEALTH', prof.mentalHealthVerification)}
                        </p>
                      )}
                      {prof.categories.includes('BUSINESS_ADVISORY') && (
                        <p
                          className={`flex items-center gap-1.5 font-medium ${
                            prof.businessAssessmentStatus === 'VERIFIED'
                              ? 'text-[#3c8230]'
                              : 'text-amber-700'
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {verificationLabel('BUSINESS_ADVISORY', prof.businessAssessmentStatus)}
                        </p>
                      )}
                    </div>

                    <h2 className="mt-3 text-[20px] font-semibold text-[#0d210b]">
                      {prof.name}
                    </h2>
                    <p className="text-[14px] text-[#4a5e48]">
                      {prof.title} · {prof.yearsExperience} yrs
                    </p>
                    <p className="mt-2.5 flex items-center gap-1.5 text-[13px] text-[#3a4f38]">
                      <MapPin className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                      {prof.city} · {prof.languages.map((l) => LANGUAGE_LABELS[l]).join(', ')}
                    </p>
                    <p className="mt-3 flex-1 text-[13px] leading-[1.6] text-[#4a5e48]">
                      {prof.specialisations.join(' · ')}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#ebf3ea] pt-4">
                      <span className="text-[14px] font-semibold tabular-nums text-[#173812]">
                        {formatRwf(prof.priceRwf)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectProfessional(prof)}
                          className="cursor-pointer rounded-[4px] border border-[#cfe2ce] px-3.5 py-2 text-[13px] font-medium text-[#173812] hover:bg-[#f2faf1]"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookProfessional(prof)}
                          className="cursor-pointer rounded-[4px] bg-[#5db14d] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4ea03f]"
                        >
                          Request
                        </button>
                      </div>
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
