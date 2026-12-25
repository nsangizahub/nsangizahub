import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PageId, UserSession } from '../../models/nsangizaModels';
import type { TranslationPack } from '../../models/translations';
import { NsangizaLogo } from './NsangizaLogo';

interface HeaderProps {
  activePage: PageId;
  session: UserSession | null;
  t: TranslationPack;
  onNavigate: (page: PageId) => void;
  onOpenAuth: () => void;
}

export function Header({
  activePage,
  session,
  t,
  onNavigate,
  onOpenAuth,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navItems: { id: PageId; label: string }[] = [
    { id: 'home', label: t.navHome },
    { id: 'about', label: t.navAbout },
    { id: 'services', label: t.navServices },
    { id: 'directory', label: t.navDirectory },
    { id: 'resources', label: t.navResources },
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 18);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSelect = (page: PageId) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-sm shadow-[0_4px_20px_rgba(13,33,11,0.06)]'
          : 'bg-white'
      }`}
    >
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between gap-8 px-5 sm:px-8 lg:h-[86px] lg:px-10">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          aria-label="Nsangiza Hub home"
          className="cursor-pointer whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5db14d]"
        >
          <NsangizaLogo size={38} />
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 lg:gap-9"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(item.id)}
                className={`relative cursor-pointer whitespace-nowrap shrink-0 py-1.5 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5db14d] ${
                  isActive
                    ? 'font-medium text-[#5db14d]'
                    : 'font-normal text-[#1d2d1b] hover:text-[#5db14d]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#5db14d]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => (session ? handleSelect('workspace') : onOpenAuth())}
            className="hidden sm:inline-flex cursor-pointer items-center justify-center whitespace-nowrap shrink-0 rounded-[4px] bg-[#5db14d] px-6 py-3 text-[15px] font-medium text-white transition-all duration-200 hover:bg-[#4ea03f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173812] lg:px-7"
          >
            {session ? `${session.role === 'SUPER_ADMIN' ? 'Admin' : session.role === 'PROFESSIONAL' ? 'Pro' : 'My'} Workspace` : t.signIn}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[4px] text-[#0d210b] transition-colors hover:bg-[#e8f8e8] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-modal-backdrop border-t border-[#e1efe0] bg-white px-5 pb-6 pt-3 shadow-lg md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center rounded-[4px] px-3 text-left text-[15px] ${
                    isActive
                      ? 'bg-[#e8f8e8] font-medium text-[#173812]'
                      : 'text-[#1d2d1b] hover:bg-[#f4fbf4]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              if (session) {
                handleSelect('workspace');
              } else {
                onOpenAuth();
              }
            }}
            className="mt-4 flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-[4px] bg-[#5db14d] px-5 text-[15px] font-medium text-white hover:bg-[#4ea03f]"
          >
            {session ? 'Open Workspace' : t.signIn}
          </button>
        </div>
      )}
    </header>
  );
}
