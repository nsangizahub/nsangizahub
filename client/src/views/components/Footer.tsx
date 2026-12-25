import { useState, type FormEvent } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
} from 'lucide-react';
import {
  EMPTY_SITE_CONTENT,
  LANGUAGE_CODES,
  LANGUAGE_LABELS,
  buildTelHref,
  parseContactPhones,
  type LanguageCode,
  type PageId,
  type SiteContentConfig,
} from '../../models/nsangizaModels';
import { apiClient } from '../../services/apiClient';
import type { TranslationPack } from '../../models/translations';
import { validateEmailAddress } from '../../viewmodels/filters';
import { NsangizaLogo } from './NsangizaLogo';
import { SocialIconLinks } from './SocialLinks';

interface FooterProps {
  activePage: PageId;
  language: LanguageCode;
  t: TranslationPack;
  siteContent?: SiteContentConfig;
  showScrollTop: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onChangeLanguage: (code: LanguageCode) => void;
  onNavigate: (
    page: PageId,
    options?: { resourceTab?: 'articles' | 'seminars' | 'books' }
  ) => void;
  onOpenEmergency: () => void;
  onOpenAdminAuth: () => void;
}

export function Footer({
  activePage,
  language,
  t,
  siteContent = EMPTY_SITE_CONTENT,
  showScrollTop,
  isInstalled,
  onInstallApp,
  onChangeLanguage,
  onNavigate,
  onOpenEmergency,
  onOpenAdminAuth,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState<string | null>(null);
  const contactPhones = parseContactPhones(siteContent.contactPhone);
  const hasContactInfo = Boolean(
    siteContent.contactEmail.trim() ||
      contactPhones.length > 0 ||
      siteContent.workAddress.trim() ||
      siteContent.workingHours.trim()
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmailAddress(email);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    const clean = email.trim();
    try {
      await apiClient.subscribeNewsletter(clean);
      setSubscribed(clean);
      setEmail('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to subscribe right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="relative bg-[#e8f8e8] pt-14 text-[#0d210b] lg:pt-16">
      <div className="mx-auto max-w-[1260px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-12 pb-12 lg:grid-cols-12 lg:gap-8 lg:pb-14">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="Nsangiza Hub home"
              className="cursor-pointer transition-opacity hover:opacity-90"
            >
              <NsangizaLogo size={42} />
            </button>
            <p className="mt-3 max-w-[490px] text-[14px] leading-[1.7] text-[#3a4f38]">
              {siteContent.educationalDisclaimer || t.educationalDisclaimer}
            </p>

            {/* Contact & Work Address */}
            {hasContactInfo && (
              <div className="mt-6 max-w-[560px]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#173812]">
                  Contact Nsangiza Hub
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 text-[13.5px] text-[#1f341d] sm:grid-cols-2">
                  {siteContent.contactEmail.trim() && (
                    <a
                      href={`mailto:${siteContent.contactEmail}`}
                      className="inline-flex items-center gap-2 hover:text-[#5db14d]"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                      <span className="truncate">{siteContent.contactEmail}</span>
                    </a>
                  )}
                  {contactPhones.length > 0 && (
                    <div className="flex flex-col items-start gap-2 sm:col-span-2">
                      {contactPhones.map((phone) => (
                        <a
                          key={phone}
                          href={buildTelHref(phone)}
                          aria-label={`Call ${phone}`}
                          className="inline-flex items-center gap-2 hover:text-[#5db14d]"
                        >
                          <Phone
                            className="h-4 w-4 shrink-0 text-[#5db14d]"
                            aria-hidden="true"
                          />
                          <span>{phone}</span>
                        </a>
                      ))}
                    </div>
                  )}
                  {siteContent.workAddress.trim() && (
                    <p className="inline-flex items-start gap-2 sm:col-span-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                      <span>{siteContent.workAddress}</span>
                    </p>
                  )}
                  {siteContent.workingHours.trim() && (
                    <p className="inline-flex items-center gap-2 sm:col-span-2 text-[#3a4f38]">
                      <Clock className="h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                      <span>{siteContent.workingHours}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            <SocialIconLinks siteContent={siteContent} className="mt-5" />

            <nav
              aria-label="Footer"
              className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px]"
            >
              {(
                [
                  ['home', t.navHome],
                  ['about', t.navAbout],
                  ['services', t.navServices],
                  ['directory', t.navDirectory],
                  ['resources', t.navResources],
                ] as [PageId, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className={`cursor-pointer whitespace-nowrap transition-colors ${
                    activePage === id
                      ? 'font-medium text-[#5db14d]'
                      : 'text-[#1f341d] hover:text-[#5db14d]'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('resources', { resourceTab: 'seminars' })}
                className="cursor-pointer whitespace-nowrap text-[#1f341d] hover:text-[#5db14d]"
              >
                Seminars
              </button>
              <button
                type="button"
                onClick={() => onNavigate('resources', { resourceTab: 'books' })}
                className="cursor-pointer whitespace-nowrap text-[#1f341d] hover:text-[#5db14d]"
              >
                Books
              </button>
            </nav>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              {/* Language Switcher */}
              <div
                role="group"
                aria-label="Choose language"
                className="inline-flex items-center gap-1 rounded-[6px] bg-white/80 p-1"
              >
                {LANGUAGE_CODES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLanguage(code)}
                    className={`cursor-pointer whitespace-nowrap rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      language === code
                        ? 'bg-[#173812] text-white'
                        : 'text-[#283e26] hover:bg-[#e8f8e8]'
                    }`}
                  >
                    {LANGUAGE_LABELS[code]}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenEmergency}
                className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#173812] underline decoration-[#5db14d] underline-offset-4 hover:text-[#5db14d]"
              >
                <PhoneCall className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                {t.emergencyLabel}
              </button>

              {isInstalled ? (
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#b7e2b3] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#173812]">
                  <CheckCircle2 className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                  App Installed
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#173812] px-4 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#102a0c]"
                >
                  <Download className="h-4 w-4 text-[#8be27b]" aria-hidden="true" />
                  Install App
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Newsletter */}
          <div className="lg:col-span-5 lg:pl-10">
            <h3 className="text-[19px] font-medium text-[#0d210b]">
              {t.subscribeHeading}
            </h3>

            {subscribed ? (
              <div className="mt-5 rounded-[6px] border border-[#b7e2b3] bg-white p-4 text-[14px] text-[#173812]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#5db14d]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">Subscribed</p>
                    <p className="mt-0.5 text-[#4a5e48]">
                      Newsletter updates will be sent to {subscribed}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubscribed(null);
                      }}
                      className="mt-2 cursor-pointer text-[13px] font-medium text-[#5db14d] underline"
                    >
                      Use a different email
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3">
                <div>
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email Address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Email Address"
                    className="h-[46px] w-full rounded-[4px] border border-transparent bg-white px-4 text-center text-[14px] text-[#0d210b] placeholder:text-[#7c8f7a] focus:border-[#5db14d] focus:outline-none"
                  />
                  {error && (
                    <p
                      id="newsletter-error"
                      role="alert"
                      className="mt-1.5 text-[13px] font-medium text-[#a93226]"
                    >
                      {error}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#5db14d] text-[15px] font-medium text-white transition-colors hover:bg-[#4ea03f] disabled:opacity-80"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    t.subscribeBtn
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#d6ebd3] py-6 text-[13px] text-[#425740]">
          <p className="flex flex-wrap items-center gap-2">
            <span>Copyright © 2026 Nsangiza Hub. All rights reserved.</span>
            <span aria-hidden="true">·</span>
            <span>Rwanda · Psychological Support &amp; Business Counselling</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.ishconnect.rw"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[#5db14d]"
            >
              Developed by Ish
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className={`cursor-pointer transition-colors ${
                activePage === 'privacy'
                  ? 'text-[#5db14d] underline underline-offset-4'
                  : 'text-[#173812] hover:text-[#5db14d]'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className={`cursor-pointer transition-colors ${
                activePage === 'terms'
                  ? 'text-[#5db14d] underline underline-offset-4'
                  : 'text-[#173812] hover:text-[#5db14d]'
              }`}
            >
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={onOpenAdminAuth}
              title="Admin sign in"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#425740] transition-colors hover:bg-white/70 hover:text-[#173812]"
              aria-label="Admin sign in"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll back to top"
        className={`fixed bottom-6 right-6 z-30 inline-flex h-[46px] w-[46px] cursor-pointer items-center justify-center rounded-full bg-[#5db14d] text-white shadow-[0_6px_18px_rgba(23,56,18,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#4ea03f] ${
          showScrollTop
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>
    </footer>
  );
}
