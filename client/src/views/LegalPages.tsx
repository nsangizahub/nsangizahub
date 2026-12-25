import {
  ArrowLeft,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  buildTelHref,
  parseContactPhones,
  type EmergencyContact,
  type LegalSection,
  type PageId,
  type SiteContentConfig,
} from '../models/nsangizaModels';
import { SocialIconLinks } from './components/SocialLinks';

interface LegalPageProps {
  siteContent: SiteContentConfig;
  sections?: LegalSection[];
  emergencyContacts?: EmergencyContact[];
  onNavigate: (page: PageId) => void;
  onOpenEmergency: () => void;
}

function LegalContactCard({
  siteContent,
  emergencyContacts,
  onOpenEmergency,
}: {
  siteContent: SiteContentConfig;
  emergencyContacts?: EmergencyContact[];
  onOpenEmergency: () => void;
}) {
  const hasEmergencyContacts = Boolean(
    emergencyContacts && emergencyContacts.length > 0
  );
  const emergencySummary = hasEmergencyContacts
    ? (emergencyContacts ?? []).slice(0, 3).map((c) => `${c.number} (${c.label})`).join(', ')
    : '';
  const hasContactDetails = Boolean(
    siteContent.contactEmail.trim() ||
      siteContent.contactPhone.trim() ||
      siteContent.workAddress.trim() ||
      siteContent.workingHours.trim()
  );
  return (
    <aside className="rounded-[16px] border border-[#d6ebd3] bg-[#f4fbf3] p-6">
      <h2 className="text-[16px] font-semibold text-[#0d210b]">
        Contact Nsangiza Hub
      </h2>
      <p className="mt-1 text-[13px] leading-[1.6] text-[#425740]">
        For data privacy requests, compliance inquiries, or legal notices, reach our team directly:
      </p>
      {hasContactDetails ? (
        <dl className="mt-4 space-y-2.5 text-[13.5px] text-[#173812]">
          {siteContent.contactEmail.trim() && (
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Email</dt>
                <dd>
                  <a
                    href={`mailto:${siteContent.contactEmail}`}
                    className="font-medium underline decoration-[#5db14d] underline-offset-4 hover:text-[#5db14d]"
                  >
                    {siteContent.contactEmail}
                  </a>
                </dd>
              </div>
            </div>
          )}
          {parseContactPhones(siteContent.contactPhone).map((phone) => (
            <div key={phone} className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Phone</dt>
                <dd>
                  <a href={buildTelHref(phone)} className="hover:text-[#5db14d]">
                    {phone}
                  </a>
                </dd>
              </div>
            </div>
          ))}
          {siteContent.workAddress.trim() && (
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Work Address</dt>
                <dd>{siteContent.workAddress}</dd>
              </div>
            </div>
          )}
          {siteContent.workingHours.trim() && (
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Working Hours</dt>
                <dd>{siteContent.workingHours}</dd>
              </div>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-4 text-[13px] leading-[1.6] text-[#425740]">
          Contact details have not been published yet.
        </p>
      )}

      <SocialIconLinks siteContent={siteContent} className="mt-5" />

      <div className="mt-5 border-t border-[#d6ebd3] pt-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#8a3228]">
          Immediate Safety Support
        </p>
        <p className="mt-1 text-[12.5px] leading-[1.55] text-[#425740]">
          {hasEmergencyContacts
            ? `Nsangiza Hub is not an emergency service. Reach official lines directly: ${emergencySummary}.`
            : 'Nsangiza Hub is not an emergency service. Emergency contacts have not been published on this site yet; if you are in immediate danger, contact local emergency services directly.'}
        </p>
        <button
          type="button"
          onClick={onOpenEmergency}
          className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-semibold text-[#173812] underline decoration-[#5db14d] underline-offset-4 hover:text-[#5db14d]"
        >
          <PhoneCall className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
          View Crisis &amp; Helpline Contacts
        </button>
      </div>
    </aside>
  );
}

function LegalDocumentLayout({
  eyebrow,
  title,
  intro,
  icon: Icon,
  sections,
  siteContent,
  emergencyContacts,
  switchLabel,
  switchPage,
  onNavigate,
  onOpenEmergency,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  icon: typeof ShieldCheck;
  sections: LegalSection[];
  siteContent: SiteContentConfig;
  emergencyContacts?: EmergencyContact[];
  switchLabel: string;
  switchPage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenEmergency: () => void;
}) {
  return (
    <div className="bg-white">
      {/* Page Hero */}
      <section className="border-b border-[#e4f0e3] bg-[#f6fcf5] py-12 lg:py-16">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#173812] hover:text-[#5db14d]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </button>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-[760px]">
              <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#5db14d]">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {eyebrow}
              </p>
              <h1 className="mt-2 text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#0d210b] sm:text-[40px]">
                {title}
              </h1>
              {intro && (
                <p className="mt-3 text-[15.5px] leading-[1.7] text-[#3a4f38]">
                  {intro}
                </p>
              )}
            </div>
            {siteContent.legalLastUpdated.trim() && (
              <div className="shrink-0 rounded-[12px] border border-[#d6ebd3] bg-white px-4 py-3 text-[12.5px] text-[#3a4f38]">
                <p className="font-semibold text-[#0d210b]">Last Updated</p>
                <p className="mt-0.5">{siteContent.legalLastUpdated}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Body Grid */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:px-10">
          {/* Article */}
          <article className="max-w-[820px] space-y-9 lg:col-span-8">
            {sections.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-[#cfe2ce] bg-[#f7fcf6] p-6 text-[14px] leading-[1.6] text-[#4a5e48]">
                This document has not been published yet. Please check back soon.
              </div>
            ) : (
              sections.map((sec) => (
                <section key={sec.id} id={sec.id} className="scroll-mt-24">
                  <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-[#0d210b]">
                    {sec.title}
                  </h2>
                  {sec.paragraphs?.map((para, idx) => (
                    <p
                      key={idx}
                      className="mt-3 text-[15px] leading-[1.75] text-[#364b34]"
                    >
                      {para}
                    </p>
                  ))}
                  {sec.items && (
                    <ul className="mt-3 space-y-2.5 pl-5 text-[15px] leading-[1.7] text-[#364b34] list-disc marker:text-[#5db14d]">
                      {sec.items.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e4f0e3] pt-6">
              {siteContent.contactEmail.trim() ? (
                <p className="text-[13px] text-[#4a5e48]">
                  Questions about this policy? Email{' '}
                  <a
                    href={`mailto:${siteContent.contactEmail}`}
                    className="font-medium text-[#173812] underline decoration-[#5db14d] underline-offset-4"
                  >
                    {siteContent.contactEmail}
                  </a>
                  .
                </p>
              ) : (
                <p className="text-[13px] text-[#4a5e48]">
                  Questions about this policy can be sent once contact details are published.
                </p>
              )}
              <button
                type="button"
                onClick={() => onNavigate(switchPage)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-[#cfe2ce] bg-[#f4fbf3] px-4 py-2 text-[13px] font-semibold text-[#173812] hover:bg-[#e6f6e4]"
              >
                <FileText className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                {switchLabel}
              </button>
            </div>
          </article>

          {/* Sidebar */}
          <div className="space-y-6 lg:col-span-4">
            <div className="lg:sticky lg:top-24 space-y-6">
              {sections.length > 0 && (
                <nav
                  aria-label="Document sections"
                  className="rounded-[16px] border border-[#e4f0e3] bg-white p-5"
                >
                  <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#556b53]">
                    On This Page
                  </h2>
                  <ul className="mt-3 space-y-2 text-[13.5px]">
                    {sections.map((sec) => (
                      <li key={sec.id}>
                        <a
                          href={`#${sec.id}`}
                          className="block rounded-[6px] px-2 py-1 text-[#2a4028] transition-colors hover:bg-[#f4fbf3] hover:text-[#173812]"
                        >
                          {sec.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              <LegalContactCard
                siteContent={siteContent}
                emergencyContacts={emergencyContacts}
                onOpenEmergency={onOpenEmergency}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PrivacyPolicyView({
  siteContent,
  sections = [],
  emergencyContacts,
  onNavigate,
  onOpenEmergency,
}: LegalPageProps) {
  return (
    <LegalDocumentLayout
      eyebrow="Privacy & Data Protection"
      title="Privacy Policy"
      intro={siteContent.privacyIntro}
      icon={ShieldCheck}
      sections={sections}
      siteContent={siteContent}
      emergencyContacts={emergencyContacts}
      switchLabel="Read Terms & Conditions"
      switchPage="terms"
      onNavigate={onNavigate}
      onOpenEmergency={onOpenEmergency}
    />
  );
}

export function TermsView({
  siteContent,
  sections = [],
  emergencyContacts,
  onNavigate,
  onOpenEmergency,
}: LegalPageProps) {
  return (
    <LegalDocumentLayout
      eyebrow="Platform Agreement"
      title="Terms & Conditions"
      intro={siteContent.termsIntro}
      icon={Scale}
      sections={sections}
      siteContent={siteContent}
      emergencyContacts={emergencyContacts}
      switchLabel="Read Privacy Policy"
      switchPage="privacy"
      onNavigate={onNavigate}
      onOpenEmergency={onOpenEmergency}
    />
  );
}
