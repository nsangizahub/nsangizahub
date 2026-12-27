import {
  ArrowRight,
  Brain,
  Briefcase,
  Calendar,
  ExternalLink,
  HeartPulse,
  Mail,
  MapPin,
  Quote,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  EMPTY_SITE_CONTENT,
  type EducationalResource,
  type PageId,
  type ProfessionalProfile,
  type PublicStaffProfile,
  type SeminarItem,
  type ServiceCategory,
  type SiteContentConfig,
} from '../models/nsangizaModels';
import type { TranslationPack } from '../models/translations';
import { formatRwf, isCategoryVerified } from '../viewmodels/filters';
import { Reveal } from './components/Reveal';
import { SafeImage } from './components/SafeImage';

interface PublicHomeViewProps {
  t: TranslationPack;
  siteContent?: SiteContentConfig;
  professionals: ProfessionalProfile[];
  seminars: SeminarItem[];
  resources: EducationalResource[];
  publishedStaff: PublicStaffProfile[];
  onNavigate: (
    page: PageId,
    options?: {
      category?: 'ALL' | ServiceCategory;
      resourceTab?: 'articles' | 'seminars' | 'books';
    }
  ) => void;
  onSelectProfessional: (prof: ProfessionalProfile) => void;
  onSelectResource: (res: EducationalResource) => void;
  onOpenEmergency: () => void;
  onOpenAuth: () => void;
}

export function PublicHomeView({
  t,
  siteContent,
  professionals,
  seminars,
  resources,
  publishedStaff,
  onNavigate,
  onSelectProfessional,
  onSelectResource,
  onOpenEmergency,
  onOpenAuth,
}: PublicHomeViewProps) {
  const cms = siteContent ?? EMPTY_SITE_CONTENT;
  const featuredPros = professionals.filter((p) => p.active !== false).slice(0, 3);
  const featuredResources = resources.slice(0, 3);

  return (
    <div className="w-full overflow-x-clip">
      {/* 1. Slanted Mint Hero (Health couch visual rhythm) */}
      <section className="relative bg-white">
        <div
          className="relative overflow-hidden bg-[#e8f8e8]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 91%)' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-32 top-16 hidden h-[340px] w-[340px] rounded-full bg-[#dff5dc] lg:block"
          />

          <div className="relative mx-auto flex min-h-[540px] max-w-[1320px] items-center px-5 pb-28 pt-16 sm:px-8 lg:min-h-[650px] lg:px-10 lg:pb-32 lg:pt-20">
            <div className="relative z-10 max-w-[590px]">
              <p className="animate-hero-enter text-[14px] font-medium text-[#458f38]">
                {cms.heroEyebrow || t.heroEyebrow}
              </p>
              <h1 className="animate-hero-enter-delay-1 mt-3 text-[clamp(2.45rem,4.6vw,4rem)] font-normal leading-[1.12] tracking-[-0.025em] text-[#0d210b] [text-wrap:balance]">
                {cms.heroTitle || t.heroTitle}
              </h1>
              <p className="animate-hero-enter-delay-2 mt-5 max-w-[500px] text-[17px] leading-[1.68] text-[#283e26] sm:text-[19px]">
                {cms.heroSubtitle || t.heroSubtitle}
              </p>

              <div className="animate-hero-enter-delay-2 mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('directory', { category: 'MENTAL_HEALTH' })}
                  className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-bl-[14px] rounded-r-[4px] rounded-tl-[4px] bg-[#173812] px-7 py-4 text-[15px] font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#102a0c]"
                >
                  {cms.heroPrimaryCta || t.heroPrimaryCta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('directory', { category: 'BUSINESS_ADVISORY' })}
                  className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-[4px] border border-[#173812]/30 bg-white/80 px-6 py-4 text-[15px] font-medium text-[#173812] transition-colors hover:border-[#5db14d] hover:bg-white"
                >
                  {cms.heroSecondaryCta || t.heroSecondaryCta}
                </button>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="dot-grid pointer-events-none absolute bottom-24 right-[40%] hidden h-[136px] w-[104px] opacity-90 xl:block"
            />
          </div>

          <div className="pointer-events-none absolute -right-28 top-1/2 hidden h-[500px] w-[500px] -translate-y-1/2 overflow-hidden rounded-full border-[18px] border-[#5db14d] bg-white shadow-sm md:block lg:-right-28 lg:h-[640px] lg:w-[640px] xl:-right-20 xl:h-[700px] xl:w-[700px]">
            <SafeImage
              src={cms.heroImageUrl}
              alt="Rwandan psychological counsellor inside a calm sunlit Nsangiza Hub studio"
              className="h-full w-full object-cover object-center"
              fallbackLabel="Nsangiza Hub"
              priority
              maxWidth={1400}
            />
          </div>
        </div>

        {/* Mobile Hero Circular Portrait */}
        <div className="relative z-10 mx-auto -mt-20 flex justify-end px-6 md:hidden">
          <div className="h-[176px] w-[176px] overflow-hidden rounded-full border-[8px] border-[#5db14d] bg-white shadow-md">
            <SafeImage
              src={cms.heroImageUrl}
              alt="Rwandan psychological counsellor inside a calm sunlit studio"
              className="h-full w-full object-cover object-center"
              fallbackLabel="Nsangiza Hub"
              priority
              maxWidth={600}
            />
          </div>
        </div>
      </section>

      {/* 2. Two Core Service Pillars (80% Mental Health / 20% Business Counselling) */}
      <section className="relative bg-white pb-20 pt-20 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
          <Reveal variant="fade-up" className="max-w-[680px]">
            <h2 className="text-[clamp(2rem,3.4vw,2.9rem)] font-normal leading-[1.2] tracking-[-0.02em] text-[#0d210b] [text-wrap:balance]">
              {cms.pillarTitle || t.pillarTitle}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.7] text-[#3a4f38] sm:text-[18px]">
              {cms.pillarSubtitle || t.pillarSubtitle}
            </p>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-7 lg:grid-cols-12">
            {/* Primary Pillar: 80% Emphasis */}
            <Reveal variant="fade-up" className="lg:col-span-7">
              <article className="flex h-full flex-col justify-between rounded-bl-[56px] bg-[#5db14d] p-9 text-white sm:p-11">
                <div>
                  <div className="inline-flex h-[64px] w-[64px] items-center justify-center rounded-full bg-white/18">
                    <HeartPulse className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
                  </div>
                  <p className="mt-6 text-[13px] font-medium text-white/85">
                    Primary Focus · 80% Platform Emphasis
                  </p>
                  <h3 className="mt-2 text-[28px] font-medium leading-[1.25] tracking-[-0.015em]">
                    {cms.mentalHealthTitle || t.mentalHealthTitle}
                  </h3>
                  <p className="mt-4 max-w-[500px] text-[15px] leading-[1.75] text-white/95">
                    {cms.mentalHealthDescription || t.mentalHealthDescription}
                  </p>
                  <ul className="mt-6 grid grid-cols-1 gap-2 text-[14px] text-white/95 sm:grid-cols-2">
                    <li>· Verified mental-health directory</li>
                    <li>· Chat, audio, video &amp; in-person</li>
                    <li>· Private check-ins &amp; follow-ups</li>
                    <li>· Seminars &amp; collective classes</li>
                  </ul>
                </div>

                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('directory', { category: 'MENTAL_HEALTH' })}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#173812] px-7 py-3.5 text-[14px] font-medium text-white hover:bg-[#102a0c]"
                  >
                    Browse Mental Health Directory
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenEmergency}
                    className="cursor-pointer text-[14px] font-medium text-white underline underline-offset-4 hover:text-white/85"
                  >
                    Emergency Info
                  </button>
                </div>
              </article>
            </Reveal>

            {/* Secondary Pillar: Business Counselling & Development */}
            <Reveal variant="fade-up" delayMs={100} className="lg:col-span-5">
              <article className="flex h-full flex-col justify-between rounded-bl-[56px] bg-[#f4fbf3] p-9 text-[#0d210b] sm:p-10">
                <div>
                  <div className="inline-flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#dcefd9] text-[#173812]">
                    <Briefcase className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
                  </div>
                  <p className="mt-6 text-[13px] font-medium text-[#458f38]">
                    Growth Advisory · Separate Assessment Track
                  </p>
                  <h3 className="mt-2 text-[25px] font-medium leading-[1.25] tracking-[-0.015em]">
                    {cms.businessTitle || t.businessTitle}
                  </h3>
                  <p className="mt-4 text-[15px] leading-[1.7] text-[#3a4f38]">
                    {cms.businessDescription || t.businessDescription}
                  </p>
                </div>

                <div className="mt-9">
                  <button
                    type="button"
                    onClick={() => onNavigate('directory', { category: 'BUSINESS_ADVISORY' })}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#173812] px-6 py-3.5 text-[14px] font-medium text-white hover:bg-[#102a0c]"
                  >
                    Find Business Advisors
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Verified Professionals Preview (Curved Mint Top Band) */}
      <section className="relative bg-white pb-20 pt-2 lg:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[310px] rounded-tl-[88px] rounded-tr-[48px] bg-[#e8f8e8]"
        />
        <div className="relative z-10 mx-auto max-w-[1180px] px-5 pt-16 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <Reveal variant="fade-up" className="max-w-[540px]">
              <h2 className="text-[clamp(2rem,3.3vw,2.75rem)] font-normal leading-[1.2] text-[#0d210b]">
                Connect with verified professionals
              </h2>
              <p className="mt-3 text-[16px] text-[#3a4f38]">
                Mental-health verification and business-advisor assessment are
                maintained separately for clarity and trust.
              </p>
            </Reveal>
            <button
              type="button"
              onClick={() => onNavigate('directory', { category: 'ALL' })}
              className="cursor-pointer whitespace-nowrap rounded-[4px] bg-[#173812] px-7 py-3.5 text-[14px] font-medium text-white hover:bg-[#102a0c]"
            >
              View Full Directory
            </button>
          </div>

          {featuredPros.length === 0 ? (
            <div className="mt-10 rounded-[14px] border border-dashed border-[#cfe2ce] bg-white p-8 text-center text-[14px] text-[#4a5e48]">
              No professionals have been published yet. Check back soon.
            </div>
          ) : (
          <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3">
            {featuredPros.map((prof, idx) => (
              <Reveal key={prof.id} variant="fade-up" delayMs={idx * 90}>
                <article
                  onClick={() => onSelectProfessional(prof)}
                  className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-bl-[44px] bg-white shadow-[0_14px_34px_rgba(13,33,11,0.08)] transition-all duration-300 hover:-translate-y-1.5"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#dcefd9]">
                    <SafeImage
                      src={prof.imageUrl}
                      alt={prof.name}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      fallbackLabel={prof.name}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#458f38]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {prof.categories.includes('MENTAL_HEALTH')
                        ? isCategoryVerified(prof, 'MENTAL_HEALTH')
                          ? 'Mental Health Verified'
                          : 'Mental Health Pending Review'
                        : 'Business Assessment Approved'}
                    </p>
                    <h3 className="mt-1.5 text-[19px] font-semibold text-[#0d210b]">
                      {prof.name}
                    </h3>
                    <p className="text-[14px] text-[#4a5e48]">{prof.title}</p>
                    <div className="mt-auto flex items-center justify-between pt-5 text-[13px] text-[#3a4f38]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                        {prof.city}
                      </span>
                      <span className="font-medium tabular-nums text-[#173812]">
                        {formatRwf(prof.priceRwf)}
                      </span>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* 4. Seminar Workshop Feature Banner */}
      <section className="mx-auto max-w-[1180px] px-5 pb-20 sm:px-8 lg:pb-24">
        <Reveal variant="zoom-in">
          <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-bl-[56px] rounded-tr-[16px] bg-[#f4fbf3] lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SafeImage
                src={cms.seminarsImageUrl}
                alt="Wellbeing and entrepreneurship seminar workshop room in Rwanda"
                className="aspect-[16/10] w-full object-cover"
                fallbackLabel="Seminars & Collective Classes"
              />
            </div>
            <div className="p-8 sm:p-10 lg:col-span-5">
              <p className="text-[13px] font-medium text-[#458f38]">
                {cms.seminarsEyebrow || t.seminarsEyebrow}
              </p>
              <h2 className="mt-2 text-[28px] font-normal leading-[1.25] text-[#0d210b]">
                {cms.seminarsTitle || t.seminarsTitle}
              </h2>
              <p className="mt-3 text-[14px] leading-[1.7] text-[#3a4f38]">
                {seminars.length === 0
                  ? 'No seminars are scheduled yet. Check back soon for upcoming sessions.'
                  : `${seminars.length} upcoming seminar${seminars.length === 1 ? '' : 's'} spanning mental resilience, family dialogue, and SME cashflow planning.`}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('resources', { resourceTab: 'seminars' })}
                className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#5db14d] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#4ea03f]"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Browse Seminars
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 5. Educational Resources Preview */}
      <section className="mx-auto max-w-[1180px] px-5 pb-20 sm:px-8 lg:pb-24">
        <Reveal variant="fade-up" className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-[clamp(2rem,3.3vw,2.75rem)] font-normal text-[#0d210b]">
              Educational resources
            </h2>
            <p className="mt-2 max-w-[540px] text-[14px] text-[#4a5e48]">
              {cms.educationalDisclaimer || t.educationalDisclaimer}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('resources', { resourceTab: 'articles' })}
            className="cursor-pointer whitespace-nowrap text-[14px] font-medium text-[#173812] underline decoration-[#5db14d] decoration-2 underline-offset-4"
          >
            All Resources &amp; Books
          </button>
        </Reveal>

        {featuredResources.length === 0 ? (
          <div className="mt-10 rounded-[14px] border border-dashed border-[#cfe2ce] bg-[#f7fcf6] p-8 text-center text-[14px] text-[#4a5e48]">
            No educational resources have been published yet. Check back soon.
          </div>
        ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {featuredResources.map((article, idx) => (
            <Reveal key={article.id} variant="fade-up" delayMs={idx * 90}>
              <article
                onClick={() => onSelectResource(article)}
                className="group cursor-pointer"
              >
                <div className="overflow-hidden rounded-[16px] bg-[#e8f8e8]">
                  <SafeImage
                    src={article.imageUrl}
                    alt={article.imageAlt}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    fallbackLabel={article.title}
                  />
                </div>
                <p className="mt-4 text-[12px] font-medium text-[#458f38]">
                  {article.topic} · {article.readTime}
                </p>
                <h3 className="mt-1.5 text-[19px] font-medium leading-[1.35] text-[#0d210b] group-hover:text-[#5db14d]">
                  {article.title}
                </h3>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#4a5e48]">
                  {article.excerpt}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
        )}
      </section>

      {/* 6. Published Staff Profiles */}
      <section className="mx-auto max-w-[1180px] px-5 pb-20 sm:px-8 lg:pb-24">
        <Reveal variant="fade-up">
          <div className="border-t border-[#e1efe0] pt-14">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[28px] font-normal text-[#0d210b]">
                  {cms.teamHeading || t.teamHeading}
                </h2>
                <p className="mt-1 text-[14px] text-[#4a5e48]">
                  {cms.teamSubtitle || t.teamSubtitle}
                </p>
              </div>
            </div>

            {publishedStaff.length === 0 ? (
              <div className="mt-8 flex flex-col items-center justify-center rounded-bl-[36px] border border-dashed border-[#c7dfc6] bg-[#f7fcf6] px-6 py-12 text-center">
                <Users className="h-8 w-8 text-[#5db14d]" aria-hidden="true" />
                <p className="mt-3 text-[16px] font-medium text-[#0d210b]">
                  {t.staffEmptyTitle}
                </p>
                <p className="mt-1.5 max-w-[480px] text-[14px] text-[#4a5e48]">
                  {t.staffEmptyBody}
                </p>
              </div>
            ) : (
              <div
                className={`mt-9 grid grid-cols-1 gap-7 ${
                  publishedStaff.length === 1
                    ? 'max-w-[380px]'
                    : publishedStaff.length === 2
                      ? 'sm:grid-cols-2 max-w-[780px]'
                      : 'sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {publishedStaff.map((staff) => {
                  const initials = staff.fullName
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? '')
                    .join('');
                  const socialEntries = Object.entries(staff.socialLinks ?? {}).filter(
                    ([, url]) => Boolean(url && url.trim())
                  );
                  return (
                    <article
                      key={staff.id}
                      className="group flex h-full flex-col overflow-hidden rounded-bl-[44px] border border-[#e0efe0] bg-white shadow-[0_12px_30px_rgba(13,33,11,0.07)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(13,33,11,0.12)]"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#e8f8e8] via-[#d3efd0] to-[#bfe7bb]">
                        {staff.imageUrl ? (
                          <SafeImage
                            src={staff.imageUrl}
                            alt={staff.fullName}
                            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            fallbackLabel={staff.fullName}
                            maxWidth={640}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[36px] font-semibold tracking-tight text-[#173812]/80">
                            {initials}
                          </div>
                        )}
                        <span className="absolute left-4 top-4 rounded-[5px] bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#173812] shadow-sm">
                          {staff.department}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <h3 className="text-[19px] font-semibold leading-[1.3] text-[#0d210b]">
                          {staff.fullName}
                        </h3>
                        <p className="mt-0.5 text-[13.5px] font-medium text-[#458f38]">
                          {staff.roleTitle}
                        </p>
                        <p className="mt-3 text-[13.5px] leading-[1.65] text-[#324630]">
                          {staff.bio}
                        </p>

                        {(staff.contactEmail || socialEntries.length > 0) && (
                          <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[#ebf3ea] pt-4">
                            {staff.contactEmail && (
                              <a
                                href={`mailto:${staff.contactEmail}`}
                                className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#d6e5d5] bg-[#f4fbf3] px-2.5 py-1 text-[11.5px] font-medium text-[#173812] transition-colors hover:bg-[#e8f8e8]"
                              >
                                <Mail className="h-3 w-3 text-[#458f38]" aria-hidden="true" />
                                Email
                              </a>
                            )}
                            {socialEntries.map(([network, url]) => (
                              <a
                                key={network}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-[5px] border border-[#d6e5d5] bg-white px-2.5 py-1 text-[11.5px] font-medium capitalize text-[#173812] transition-colors hover:bg-[#f4fbf3]"
                              >
                                {network}
                                <ExternalLink className="h-2.5 w-2.5 opacity-60" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </Reveal>
      </section>

      {/* 7. Bottom Green CTA Split (Signature Health couch visual closure) */}
      <section className="relative bg-white pt-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 top-[42%] rounded-tl-[88px] rounded-tr-[64px] bg-[#e8f8e8]"
        />
        <div className="relative mx-auto max-w-[1260px] px-5 pb-12 sm:px-8 lg:px-10 lg:pb-16">
          <Reveal variant="fade-up">
            <div className="relative grid grid-cols-1 items-stretch lg:grid-cols-12">
              <div className="relative z-10 flex flex-col justify-center rounded-bl-[68px] bg-[#5db14d] px-8 py-14 text-white sm:px-12 lg:col-span-7 lg:py-16 lg:pr-14">
                <Brain className="mb-5 h-9 w-9 text-white/90 stroke-[1.5]" aria-hidden="true" />
                <h2 className="max-w-[440px] text-[clamp(2rem,3.3vw,2.75rem)] font-normal leading-[1.2] text-white [text-wrap:balance]">
                  {cms.ctaTitle || t.ctaTitle}
                </h2>
                <p className="mt-4 max-w-[400px] text-[16px] leading-[1.65] text-white/95">
                  {cms.ctaSubtitle || t.ctaSubtitle}
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('directory', { category: 'MENTAL_HEALTH' })}
                    className="cursor-pointer rounded-[4px] border border-white/85 px-7 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-white hover:text-[#173812]"
                  >
                    Explore Directory
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="cursor-pointer rounded-[4px] bg-[#173812] px-7 py-3.5 text-[15px] font-medium text-white hover:bg-[#102a0c]"
                  >
                    {t.signIn}
                  </button>
                </div>
              </div>

              <div className="relative z-20 bg-[#5db14d] lg:col-span-5 lg:bg-transparent">
                <div className="relative h-[360px] overflow-hidden rounded-bl-[64px] bg-[#d9e9d7] sm:h-[420px] lg:-mb-10 lg:mt-8 lg:h-[calc(100%+1rem)] lg:shadow-[0_18px_40px_rgba(13,33,11,0.12)]">
                  <SafeImage
                    src={cms.ctaImageUrl}
                    alt="Nsangiza Hub collaborative counselling and business mentoring session"
                    className="h-full w-full object-cover object-center"
                    fallbackLabel="Nsangiza Hub"
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {(cms.partners ?? []).length > 0 && (
        <section
          aria-labelledby="home-partners-heading"
          className="mx-auto max-w-[1180px] px-5 pb-16 pt-8 sm:px-8"
        >
          <Reveal variant="fade-up">
            <h2
              id="home-partners-heading"
              className="text-center text-[clamp(1.75rem,3vw,2.4rem)] font-normal text-[#0d210b]"
            >
              Our partners
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {cms.partners.map((partner) => (
                <a
                  key={partner.id}
                  href={partner.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${partner.name} website (opens in a new tab)`}
                  className="group flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-[12px] border border-[#e1efe0] bg-white p-5 text-center shadow-[0_8px_22px_rgba(13,33,11,0.05)] transition-all hover:-translate-y-1 hover:border-[#b9dbb6] hover:shadow-[0_14px_28px_rgba(13,33,11,0.09)]"
                >
                  <SafeImage
                    src={partner.logoUrl}
                    alt={`${partner.name} logo`}
                    className="h-[72px] w-full object-contain"
                    fallbackLabel={partner.name}
                    maxWidth={500}
                  />
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#173812]">
                    {partner.name}
                    <ExternalLink
                      className="h-3 w-3 opacity-60 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {(cms.testimonials ?? []).length > 0 && (
        <section
          aria-labelledby="home-testimonials-heading"
          className="bg-[#f4fbf3] px-5 py-16 sm:px-8"
        >
          <div className="mx-auto max-w-[1180px]">
            <Reveal variant="fade-up">
              <h2
                id="home-testimonials-heading"
                className="text-center text-[clamp(1.75rem,3vw,2.4rem)] font-normal text-[#0d210b]"
              >
                Testimonials
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {cms.testimonials.map((testimonial) => (
                  <blockquote
                    key={testimonial.id}
                    className="flex h-full flex-col rounded-bl-[28px] border border-[#e1efe0] bg-white p-6 shadow-[0_8px_22px_rgba(13,33,11,0.05)]"
                  >
                    <Quote className="h-6 w-6 text-[#5db14d]" aria-hidden="true" />
                    <p className="mt-4 flex-1 text-[14px] leading-[1.75] text-[#324630]">
                      {testimonial.quote}
                    </p>
                    <footer className="mt-5 border-t border-[#ebf3ea] pt-3">
                      <cite className="not-italic text-[13.5px] font-semibold text-[#173812]">
                        {testimonial.name}
                      </cite>
                      {testimonial.role?.trim() && (
                        <p className="mt-0.5 text-[12px] text-[#4a5e48]">
                          {testimonial.role}
                        </p>
                      )}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </div>
  );
}
