import {
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  CircleHelp,
  Eye,
  HeartPulse,
  Lightbulb,
  PhoneCall,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import {
  EMPTY_SITE_CONTENT,
  NSANGIZA_ASSETS,
  type EmergencyContact,
  type PageId,
  type PublicStaffProfile,
  type ServiceCategory,
  type SiteContentConfig,
} from '../models/nsangizaModels';
import type { TranslationPack } from '../models/translations';
import { Reveal } from './components/Reveal';
import { SafeImage } from './components/SafeImage';

const ABOUT_FAQS = [
  {
    question: 'What is Nsangiza Hub?',
    answer:
      'Nsangiza Hub connects people in Rwanda with mental-health support, wellbeing resources, and business advisory services.',
  },
  {
    question: 'How do I find the right professional?',
    answer:
      'Browse the directory and filter by service category, location, language, and consultation option. Review each profile for its services, fees, and availability.',
  },
  {
    question: 'Can I meet a professional online or in person?',
    answer:
      'Available consultation options vary by professional. Check the professional’s profile and appointment options before booking.',
  },
  {
    question: 'How can I tell if a professional is verified?',
    answer:
      'Look for the verification status on the professional’s profile. Verified profiles have completed the platform’s document review and approval process.',
  },
  {
    question: 'Is Nsangiza Hub an emergency service?',
    answer:
      'No. Nsangiza Hub does not provide emergency response. If you are in immediate danger or facing an urgent medical crisis, contact local emergency services directly.',
  },
] as const;

const FOUNDER_NAME = 'Jean Yabese Uwineza';

function SlantedSubHero({
  title,
  subtitle,
  imageSrc,
  imageAlt,
}: {
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
}) {
  return (
    <section className="relative overflow-hidden bg-white">
      <div
        className="relative overflow-hidden bg-[#e8f8e8]"
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 88%)' }}
      >
        <div className="relative mx-auto flex min-h-[330px] max-w-[1320px] items-center px-5 pb-24 pt-14 sm:px-8 lg:min-h-[390px] lg:px-10">
          <div className="relative z-10 max-w-[560px]">
            <h1 className="animate-hero-enter text-[clamp(2.4rem,4.5vw,3.8rem)] font-normal leading-[1.1] tracking-[-0.02em] text-[#0d210b]">
              {title}
            </h1>
            {subtitle && (
              <p className="animate-hero-enter-delay-1 mt-4 max-w-[490px] text-[17px] leading-[1.65] text-[#283e26] sm:text-[19px]">
                {subtitle}
              </p>
            )}
          </div>
          <div
            aria-hidden="true"
            className="dot-grid pointer-events-none absolute bottom-16 right-[40%] hidden h-[126px] w-[104px] lg:block"
          />
        </div>

        <div className="pointer-events-none absolute -right-24 top-1/2 hidden h-[400px] w-[400px] -translate-y-1/2 overflow-hidden rounded-full border-[14px] border-[#5db14d] bg-white md:block lg:-right-20 lg:h-[460px] lg:w-[460px]">
          <SafeImage
            src={imageSrc}
            alt={imageAlt}
            className="h-full w-full object-cover object-center"
            fallbackLabel={title}
          />
        </div>
      </div>
    </section>
  );
}

export function AboutView({
  t,
  siteContent = EMPTY_SITE_CONTENT,
  emergencyContacts = [],
  publishedStaff = [],
  onNavigate,
}: {
  t: TranslationPack;
  siteContent?: SiteContentConfig;
  emergencyContacts?: EmergencyContact[];
  publishedStaff?: PublicStaffProfile[];
  onNavigate: (page: PageId, options?: { category?: 'ALL' | ServiceCategory }) => void;
}) {
  const founderProfile = publishedStaff.find(
    (staff) => staff.fullName.trim().toLowerCase() === FOUNDER_NAME.toLowerCase()
  );
  const otherTeamProfiles = publishedStaff.filter((staff) => staff !== founderProfile);

  return (
    <div>
      <SlantedSubHero
        title={siteContent.aboutTitle || 'About Nsangiza Hub'}
        subtitle={siteContent.aboutSubtitle}
        imageSrc={siteContent.heroImageUrl || NSANGIZA_ASSETS.heroCounselor}
        imageAlt="Counselling specialist at Nsangiza Hub"
      />

      <section className="mx-auto max-w-[1140px] px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <Reveal variant="fade-right" className="lg:col-span-7">
            <h2 className="text-[32px] font-normal text-[#0d210b]">
              {siteContent.aboutHeading || 'About Nsangiza Hub'}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.75] text-[#3a4f38]">
              {siteContent.aboutBody ||
                'Nsangiza Hub is a Rwanda-focused platform connecting people with mental-health professionals, wellbeing resources, and practical business advisory in one accessible place.'}
            </p>
            {(siteContent.aboutHighlights ?? []).length > 0 && (
              <ul className="mt-6 space-y-3 text-[15px] text-[#283e26]">
                {(siteContent.aboutHighlights ?? []).map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="cursor-pointer rounded-[4px] bg-[#5db14d] px-7 py-3.5 text-[14px] font-medium text-white hover:bg-[#4ea03f]"
              >
                Explore Services
              </button>
              <button
                type="button"
                onClick={() => onNavigate('directory', { category: 'ALL' })}
                className="cursor-pointer rounded-[4px] bg-[#173812] px-7 py-3.5 text-[14px] font-medium text-white hover:bg-[#102a0c]"
              >
                Browse Professionals
              </button>
            </div>
          </Reveal>

          <Reveal variant="fade-left" delayMs={100} className="lg:col-span-5">
            <div className="rounded-bl-[44px] bg-[#f4fbf3] p-8">
              <div className="flex items-center gap-2 text-[#173812]">
                <PhoneCall className="h-5 w-5 text-[#5db14d]" aria-hidden="true" />
                <h3 className="text-[20px] font-medium">{t.emergencyLabel}</h3>
              </div>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#4a5e48]">
                In an urgent safety or medical crisis, reach national emergency
                lines directly:
              </p>
              {emergencyContacts.length === 0 ? (
                <p className="mt-5 text-[14px] leading-[1.6] text-[#4a5e48]">
                  Emergency contacts have not been published yet. If you are in
                  immediate danger, contact local emergency services directly.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {emergencyContacts.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between border-b border-[#dcebdb] pb-3 last:border-0"
                    >
                      <div>
                        <p className="font-medium text-[#0d210b]">{c.label}</p>
                        <p className="text-[12px] text-[#4a5e48]">{c.detail}</p>
                      </div>
                      <span className="text-[20px] font-semibold tabular-nums text-[#173812]">
                        {c.number}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <section
        aria-labelledby="about-story-heading"
        className="bg-[#f7fcf6] px-5 py-16 sm:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-[1140px]">
          <Reveal variant="fade-up">
            <div className="mx-auto max-w-[760px] text-center">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#458f38]">
                Our story · Founded 2026
              </p>
              <h2
                id="about-story-heading"
                className="mt-3 text-[32px] font-normal text-[#0d210b]"
              >
                Support and guidance, brought together
              </h2>
              <p className="mt-4 text-[16px] leading-[1.75] text-[#3a4f38]">
                Founded in 2026 by {FOUNDER_NAME}, Founder and CEO, Nsangiza Hub
                helps people in Rwanda find mental-health support, wellbeing
                resources, and business guidance through one connected platform.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: 'The problem',
                description:
                  'Finding trusted mental-health support or practical business advice can be difficult when information and services are spread across different places.',
                Icon: Target,
              },
              {
                title: 'Our solution',
                description:
                  'Nsangiza Hub brings professional directories, appointment options, wellbeing check-ins, learning resources, and business advisory into one platform.',
                Icon: Lightbulb,
              },
              {
                title: 'Our vision',
                description:
                  'We envision a Rwanda where people and organizations can more easily find support, strengthen wellbeing, and grow with confidence.',
                Icon: Eye,
              },
            ].map(({ title, description, Icon }) => (
              <Reveal key={title} variant="fade-up">
                <article className="h-full rounded-bl-[32px] border border-[#dcebdd] bg-white p-7 shadow-[0_8px_24px_rgba(13,33,11,0.04)]">
                  <Icon className="h-7 w-7 text-[#5db14d]" aria-hidden="true" />
                  <h3 className="mt-4 text-[20px] font-medium text-[#173812]">
                    {title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.7] text-[#3a4f38]">
                    {description}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="about-team-heading"
        className="mx-auto max-w-[1140px] px-5 py-16 sm:px-8 lg:py-20"
      >
        <Reveal variant="fade-up">
          <div className="mb-8">
            <div className="flex items-center gap-3">
              <Users className="h-7 w-7 text-[#5db14d]" aria-hidden="true" />
              <h2
                id="about-team-heading"
                className="text-[30px] font-normal text-[#0d210b]"
              >
                Our Team
              </h2>
            </div>
            <p className="mt-2 text-[15px] leading-[1.7] text-[#4a5e48]">
              Meet the founder and the people helping bring Nsangiza Hub’s
              mission to life.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <article className="overflow-hidden rounded-bl-[36px] border border-[#e0efe0] bg-white shadow-[0_12px_30px_rgba(13,33,11,0.07)]">
              <div className="flex h-[200px] items-center justify-center bg-gradient-to-br from-[#e8f8e8] to-[#c7ebc5]">
                {founderProfile?.imageUrl ? (
                  <SafeImage
                    src={founderProfile.imageUrl}
                    alt={FOUNDER_NAME}
                    className="h-full w-full object-cover object-top"
                    fallbackLabel={FOUNDER_NAME}
                    maxWidth={640}
                  />
                ) : (
                  <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#173812] text-[28px] font-semibold text-white">
                    JY
                  </span>
                )}
              </div>
              <div className="p-6">
                <h3 className="text-[19px] font-semibold text-[#0d210b]">
                  {FOUNDER_NAME}
                </h3>
                <p className="mt-1 text-[14px] font-medium text-[#458f38]">
                  Founder &amp; CEO
                </p>
                <p className="mt-3 text-[14px] leading-[1.7] text-[#3a4f38]">
                  Founded Nsangiza Hub in 2026 to connect people with support
                  and practical guidance.
                </p>
              </div>
            </article>

            {otherTeamProfiles.map((staff) => (
              <article
                key={staff.id}
                className="overflow-hidden rounded-bl-[36px] border border-[#e0efe0] bg-white shadow-[0_12px_30px_rgba(13,33,11,0.07)]"
              >
                <div className="h-[200px] overflow-hidden bg-gradient-to-br from-[#e8f8e8] to-[#c7ebc5]">
                  {staff.imageUrl ? (
                    <SafeImage
                      src={staff.imageUrl}
                      alt={staff.fullName}
                      className="h-full w-full object-cover object-top"
                      fallbackLabel={staff.fullName}
                      maxWidth={640}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[32px] font-semibold text-[#173812]">
                      {staff.fullName
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase() ?? '')
                        .join('')}
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-[19px] font-semibold text-[#0d210b]">
                    {staff.fullName}
                  </h3>
                  <p className="mt-1 text-[14px] font-medium text-[#458f38]">
                    {staff.roleTitle}
                  </p>
                  {staff.department && (
                    <p className="mt-1 text-[12px] font-medium uppercase tracking-[0.08em] text-[#71816f]">
                      {staff.department}
                    </p>
                  )}
                  {staff.bio && (
                    <p className="mt-3 text-[14px] leading-[1.7] text-[#3a4f38]">
                      {staff.bio}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </section>

      <section
        aria-labelledby="about-faq-heading"
        className="mx-auto max-w-[900px] px-5 pb-20 sm:px-8 lg:pb-24"
      >
        <Reveal variant="fade-up">
          <div className="mb-8 text-center">
            <CircleHelp
              className="mx-auto h-8 w-8 text-[#5db14d]"
              aria-hidden="true"
            />
            <h2
              id="about-faq-heading"
              className="mt-3 text-[30px] font-normal text-[#0d210b]"
            >
              Frequently Asked Questions
            </h2>
          </div>
          <div className="space-y-3">
            {ABOUT_FAQS.map(({ question, answer }) => (
              <details
                key={question}
                className="group rounded-[8px] border border-[#dcebdd] bg-[#f7fcf6] px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-[#173812] marker:content-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5db14d]">
                  <span>{question}</span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-[#5db14d] transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 pr-8 text-[14px] leading-[1.7] text-[#3a4f38]">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </Reveal>
      </section>
    </div>
  );
}

export function ServicesPageView({
  t,
  siteContent = EMPTY_SITE_CONTENT,
  onNavigate,
}: {
  t: TranslationPack;
  siteContent?: SiteContentConfig;
  onNavigate: (
    page: PageId,
    options?: {
      category?: 'ALL' | ServiceCategory;
      resourceTab?: 'articles' | 'seminars' | 'books';
    }
  ) => void;
}) {
  return (
    <div>
      <SlantedSubHero
        title={siteContent.servicesTitle || t.navServices}
        subtitle={siteContent.servicesSubtitle}
        imageSrc={siteContent.heroImageUrl || NSANGIZA_ASSETS.heroCounselor}
        imageAlt="Nsangiza Hub counselling and development services"
      />

      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <Reveal variant="fade-up">
            <article className="flex h-full flex-col rounded-bl-[52px] bg-[#5db14d] p-9 text-white sm:p-11">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/18">
                <HeartPulse className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
              </div>
              <p className="mt-6 text-[13px] font-medium text-white/85">
                80% Platform Emphasis · Separate Clinical Review
              </p>
              <h2 className="mt-2 text-[28px] font-medium">{t.mentalHealthTitle}</h2>
              <ul className="mt-6 flex-1 space-y-2.5 text-[15px] text-white/95">
                <li>· Clinical, counselling, and psychological support profiles</li>
                <li>· Specialisation, language, city, and price filtering</li>
                <li>· Secure chat, audio, video calls, and in-person sessions</li>
                <li>· Private check-ins, follow-ups, and psycholiteracy guides</li>
                <li>· Mental-health seminars, collective classes, and books</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('directory', { category: 'MENTAL_HEALTH' })}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#173812] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#102a0c]"
                >
                  Open Directory
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('resources', { resourceTab: 'seminars' })}
                  className="cursor-pointer rounded-[4px] border border-white/80 px-5 py-3 text-[14px] font-medium text-white hover:bg-white hover:text-[#173812]"
                >
                  View Seminars
                </button>
              </div>
            </article>
          </Reveal>

          <Reveal variant="fade-up" delayMs={100}>
            <article className="flex h-full flex-col rounded-bl-[52px] bg-[#f4fbf3] p-9 text-[#0d210b] sm:p-11">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#dcefd9] text-[#173812]">
                <Briefcase className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
              </div>
              <p className="mt-6 text-[13px] font-medium text-[#458f38]">
                Entrepreneurship &amp; Organisations · Separate Assessment
              </p>
              <h2 className="mt-2 text-[28px] font-medium">{t.businessTitle}</h2>
              <ul className="mt-6 flex-1 space-y-2.5 text-[15px] text-[#324630]">
                <li>· Verified business advisor directory</li>
                <li>· Startup feasibility and business-plan support</li>
                <li>· Marketing, sales, and customer growth guidance</li>
                <li>· Operations, finance, and organisational development</li>
                <li>· Entrepreneurship books, workshops, and learning materials</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('directory', { category: 'BUSINESS_ADVISORY' })}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#173812] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#102a0c]"
                >
                  Open Business Advisors
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('resources', { resourceTab: 'books' })}
                  className="cursor-pointer rounded-[4px] border border-[#173812]/25 px-5 py-3 text-[14px] font-medium text-[#173812] hover:bg-white"
                >
                  Browse Books
                </button>
              </div>
            </article>
          </Reveal>
        </div>

        <Reveal variant="fade-up" delayMs={120}>
          <div className="mt-12 flex items-start gap-3 rounded-[8px] border border-[#dcebdd] bg-[#f7fcf6] p-5 text-[14px] text-[#324630]">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#5db14d]" aria-hidden="true" />
            <p>{t.paymentNotice}</p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
