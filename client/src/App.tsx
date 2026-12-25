import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { PageId } from './models/nsangizaModels';
import { useNsangizaViewModel } from './viewmodels/useNsangizaViewModel';
import { Preloader, RouteProgressBar } from './views/components/Preloader';
import { Header } from './views/components/Header';
import { Footer } from './views/components/Footer';
import { AuthModal } from './views/components/AuthModal';
import {
  AppointmentRequestModal,
  EmergencyModal,
  ProfessionalDetailModal,
  ResourceReaderModal,
} from './views/components/Modals';
import { PublicHomeView } from './views/PublicHomeView';
import { AboutView, ServicesPageView } from './views/PublicSubpages';
import { DirectoryView } from './views/DirectoryView';
import { LearningHubView } from './views/LearningHubView';
import { PrivacyPolicyView, TermsView } from './views/LegalPages';
import { WorkspacesView } from './views/WorkspacesView';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  OfflineNotice,
  PwaInstallBanner,
  PwaInstallHelpModal,
} from './views/components/PwaInstallBanner';
import {
  DevicePermissionsPromptModal,
  hasDismissedPermissionsPrompt,
  markPermissionsPromptDismissed,
} from './views/components/DevicePermissionsPromptModal';
import {
  applyOgMetaTags,
  DEFAULT_OG_IMAGE_PATH,
  setCanonicalUrl,
} from './services/shareLinks';
import { absoluteSiteUrl, pathForPage } from './services/routes';

const PAGE_SEO: Record<PageId, { title: string; description: string }> = {
  home: {
    title: 'Nsangiza Hub – Mental Health & Business Care Rwanda',
    description:
      'Connect with verified psychologists and business advisors across all 30 Rwanda districts. Book private sessions, check-ins, and seminars on Nsangiza Hub.',
  },
  about: {
    title: 'About Nsangiza Hub – Safe Support Across Rwanda',
    description:
      'Learn how Nsangiza Hub combines psychological wellbeing support and business development guidance with separate professional verification across Rwanda.',
  },
  services: {
    title: 'Services – Psychological & Business Support | Nsangiza Hub',
    description:
      'Explore confidential mental-health consultations, private check-ins, seminars, and practical business advisory services across all 30 districts of Rwanda.',
  },
  directory: {
    title: 'Find Verified Professionals in Rwanda | Nsangiza Hub',
    description:
      'Browse psychologists, counsellors, and business advisors across Rwanda by district, language, consultation format, and verified category status.',
  },
  resources: {
    title: 'Resources, Seminars & Books | Nsangiza Hub Rwanda',
    description:
      'Read psycholiteracy guides, explore wellbeing and entrepreneurship books, and register for online and in-person seminars across Rwanda.',
  },
  workspace: {
    title: 'Workspace | Nsangiza Hub',
    description:
      'Manage your private appointments, check-ins, secure messages, payments, and learning resources inside Nsangiza Hub.',
  },
  privacy: {
    title: 'Privacy Policy | Nsangiza Hub Rwanda',
    description:
      'How Nsangiza Hub protects personal data, private consultation chats, check-ins, GPS preferences, and professional credentials under Rwanda Law N° 058/2021.',
  },
  terms: {
    title: 'Terms & Conditions | Nsangiza Hub Rwanda',
    description:
      'Terms of use covering educational scope, separate professional verification tracks, dual-side payment confirmation, safety standards, and governing law in Rwanda.',
  },
};

export default function App() {
  const vm = useNsangizaViewModel();
  const pwa = usePwaInstall();
  const inWorkspaceShell = vm.activePage === 'workspace' && Boolean(vm.session);
  const [permissionsPromptOpen, setPermissionsPromptOpen] = useState(false);

  useEffect(() => {
    if (vm.isBootLoading) return;
    if (hasDismissedPermissionsPrompt()) return;
    const notifGranted = vm.notificationPermission === 'granted';
    const gpsEnabled = Boolean(vm.locationRecord) || vm.gpsWatching;
    if (notifGranted && gpsEnabled) return;
    const timer = window.setTimeout(() => {
      setPermissionsPromptOpen(true);
    }, 350);
    return () => window.clearTimeout(timer);
    // Only evaluate once after initial boot settles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vm.isBootLoading]);

  const handleClosePermissionsPrompt = () => {
    markPermissionsPromptDismissed();
    setPermissionsPromptOpen(false);
  };

  useEffect(() => {
    const seo = PAGE_SEO[vm.activePage] ?? PAGE_SEO.home;
    const canonicalUrl = absoluteSiteUrl(pathForPage(vm.activePage));
    applyOgMetaTags({
      title: seo.title,
      description: seo.description,
      imageUrl: DEFAULT_OG_IMAGE_PATH,
      url: canonicalUrl,
      type: 'website',
    });
    setCanonicalUrl(
      canonicalUrl,
      vm.activePage === 'workspace' ? 'noindex, nofollow' : 'index, follow'
    );
  }, [vm.activePage]);

  // Handle shared deep links (?resource=, ?seminar=, ?book=, ?pro=) and update og:image
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resId = params.get('resource');
    const semId = params.get('seminar');
    const bookId = params.get('book');
    const proId = params.get('pro');

    if (resId) {
      const found = vm.resources.find((r) => r.id === resId);
      if (found) {
        vm.setResourceTab('articles');
        vm.navigate('resources', { resourceTab: 'articles' });
        vm.setSelectedResource(found);
        applyOgMetaTags({
          title: `${found.title} | Nsangiza Hub`,
          description: found.excerpt,
          imageUrl: found.imageUrl,
          url: absoluteSiteUrl(`/?resource=${encodeURIComponent(found.id)}`),
          type: 'article',
        });
      }
      return;
    }
    if (semId) {
      const found = vm.seminars.find((s) => s.id === semId);
      if (found) {
        vm.navigate('resources', { resourceTab: 'seminars' });
        applyOgMetaTags({
          title: `${found.title} | Nsangiza Hub Seminar`,
          description: found.description,
          imageUrl: DEFAULT_OG_IMAGE_PATH,
          url: absoluteSiteUrl(`/?seminar=${encodeURIComponent(found.id)}`),
          type: 'website',
        });
      }
      return;
    }
    if (bookId) {
      const found = vm.books.find((b) => b.id === bookId);
      if (found) {
        vm.navigate('resources', { resourceTab: 'books' });
        applyOgMetaTags({
          title: `${found.title} | Nsangiza Hub`,
          description: found.summary,
          imageUrl: found.imageUrl,
          url: absoluteSiteUrl(`/?book=${encodeURIComponent(found.id)}`),
          type: 'website',
        });
      }
      return;
    }
    if (proId) {
      const found = vm.professionals.find((p) => p.id === proId);
      if (found) {
        vm.navigate('directory');
        vm.setSelectedProfessional(found);
        applyOgMetaTags({
          title: `${found.name} — ${found.providerType} | Nsangiza Hub`,
          description: found.biography,
          imageUrl: found.imageUrl,
          url: absoluteSiteUrl(`/?pro=${encodeURIComponent(found.id)}`),
          type: 'profile',
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep dynamic og:image in sync whenever a user views a specific resource or professional
  useEffect(() => {
    if (vm.selectedResource) {
      applyOgMetaTags({
        title: `${vm.selectedResource.title} | Nsangiza Hub`,
        description: vm.selectedResource.excerpt,
        imageUrl: vm.selectedResource.imageUrl,
        url: absoluteSiteUrl(`/?resource=${encodeURIComponent(vm.selectedResource.id)}`),
        type: 'article',
      });
    } else if (vm.selectedProfessional) {
      applyOgMetaTags({
        title: `${vm.selectedProfessional.name} | Nsangiza Hub`,
        description: vm.selectedProfessional.biography,
        imageUrl: vm.selectedProfessional.imageUrl,
        url: absoluteSiteUrl(`/?pro=${encodeURIComponent(vm.selectedProfessional.id)}`),
        type: 'profile',
      });
    }
  }, [vm.selectedResource, vm.selectedProfessional]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0d210b]">
      <Preloader visible={vm.isBootLoading} fading={vm.isBootFading} />
      <RouteProgressBar active={vm.isNavigating} transitionKey={vm.routeLoaderKey} />

      {!inWorkspaceShell && (
        <Header
          activePage={vm.activePage}
          session={vm.session}
          t={vm.t}
          onNavigate={vm.navigate}
          onOpenAuth={() => vm.openAuth('standard')}
        />
      )}

      <main
        key={vm.activePage}
        className={inWorkspaceShell ? 'flex-1' : 'flex-1 animate-hero-enter'}
      >
        {vm.activePage === 'home' && (
          <PublicHomeView
            t={vm.t}
            siteContent={vm.siteContent}
            professionals={vm.professionals}
            seminars={vm.seminars}
            resources={vm.resources}
            publishedStaff={vm.publishedStaffProfiles}
            onNavigate={vm.navigate}
            onSelectProfessional={(prof) => vm.setSelectedProfessional(prof)}
            onSelectResource={(res) => vm.setSelectedResource(res)}
            onOpenEmergency={() => vm.setEmergencyModalOpen(true)}
            onOpenAuth={() => vm.openAuth('standard')}
          />
        )}

        {vm.activePage === 'about' && (
          <AboutView
            t={vm.t}
            siteContent={vm.siteContent}
            emergencyContacts={vm.emergencyContacts}
            onNavigate={vm.navigate}
          />
        )}

        {vm.activePage === 'services' && (
          <ServicesPageView
            t={vm.t}
            siteContent={vm.siteContent}
            onNavigate={vm.navigate}
          />
        )}

        {vm.activePage === 'directory' && (
          <DirectoryView
            professionals={vm.professionals}
            filters={vm.directoryFilters}
            onChangeFilters={vm.setDirectoryFilters}
            onResetFilters={vm.resetFilters}
            onSelectProfessional={(prof) => vm.setSelectedProfessional(prof)}
            onBookProfessional={(prof) => vm.setBookingProfessional(prof)}
          />
        )}

        {vm.activePage === 'resources' && (
          <LearningHubView
            t={vm.t}
            activeTab={vm.resourceTab}
            onChangeTab={vm.setResourceTab}
            resources={vm.resources}
            seminars={vm.seminars}
            books={vm.books}
            seminarRegistrations={vm.seminarRegistrations}
            onToggleSeminar={vm.toggleSeminarRegistration}
            onSelectResource={(res) => vm.setSelectedResource(res)}
          />
        )}

        {vm.activePage === 'privacy' && (
          <PrivacyPolicyView
            siteContent={vm.siteContent}
            sections={vm.privacySections}
            emergencyContacts={vm.emergencyContacts}
            onNavigate={vm.navigate}
            onOpenEmergency={() => vm.setEmergencyModalOpen(true)}
          />
        )}

        {vm.activePage === 'terms' && (
          <TermsView
            siteContent={vm.siteContent}
            sections={vm.termsSections}
            emergencyContacts={vm.emergencyContacts}
            onNavigate={vm.navigate}
            onOpenEmergency={() => vm.setEmergencyModalOpen(true)}
          />
        )}

        {vm.activePage === 'workspace' &&
          (vm.session ? (
            <WorkspacesView
              session={vm.session}
              professionals={vm.professionals}
              appointments={vm.appointments}
              checkIns={vm.checkIns}
              checkInQuestions={vm.checkInQuestions}
              resources={vm.resources}
              books={vm.books}
              seminars={vm.seminars}
              seminarRegistrations={vm.seminarRegistrations}
              savedResourceIds={vm.savedResourceIds}
              payments={vm.payments}
              staffProfiles={vm.staffProfiles}
              managedUsers={vm.managedUsers}
              siteContent={vm.siteContent}
              auditLogs={vm.auditLogs}
              messages={vm.messages}
              paymentNotice={vm.t.paymentNotice}
              onNavigatePublic={vm.navigate}
              onOpenEmergency={() => vm.setEmergencyModalOpen(true)}
              onSelectResource={(res) => vm.setSelectedResource(res)}
              onSignOut={vm.signOut}
              onUpdateAppointmentStatus={vm.updateAppointmentStatus}
              onAddCheckIn={vm.addCheckIn}
              onDeleteCheckIn={vm.deleteCheckIn}
              onSaveCheckInQuestion={vm.saveCheckInQuestion}
              onDeleteCheckInQuestion={vm.deleteCheckInQuestion}
              onResetCheckInQuestions={vm.resetCheckInQuestions}
              onSendMessage={vm.sendConsultationMessage}
              onReceiveRemoteMessage={vm.receiveRemoteMessage}
              onToggleAvailableNow={vm.toggleProfessionalAvailableNow}
              onSetCallLive={vm.setAppointmentCallLive}
              onToggleSavedResource={vm.toggleSavedResource}
              onConfirmPaymentSide={vm.confirmPaymentSide}
              onUpdateVerification={vm.updateVerificationStatus}
              onSubmitOnboarding={vm.submitProfessionalOnboarding}
              onAddStaffProfile={vm.addStaffProfile}
              onUpdateStaffProfile={vm.updateStaffProfile}
              onToggleStaffPublished={vm.toggleStaffPublished}
              onDeleteStaffProfile={vm.deleteStaffProfile}
              onSaveProfessionalAdmin={vm.saveProfessionalAdmin}
              onAddManagedUser={vm.addManagedUser}
              onUpdateManagedUser={vm.updateManagedUser}
              onDeleteManagedUser={vm.deleteManagedUser}
              onSaveSiteContent={vm.saveSiteContent}
              onResetSiteContent={vm.resetSiteContent}
              onSaveResource={vm.saveResourceItem}
              onDeleteResource={vm.deleteResourceItem}
              onSaveBook={vm.saveBookItem}
              onDeleteBook={vm.deleteBookItem}
              emergencyContacts={vm.emergencyContacts}
              privacySections={vm.privacySections}
              termsSections={vm.termsSections}
              onDeleteProfessionalAdmin={vm.deleteProfessionalAdmin}
              onSaveEmergencyContact={vm.saveEmergencyContact}
              onDeleteEmergencyContact={vm.deleteEmergencyContact}
              onSaveLegalSection={vm.saveLegalSection}
              onDeleteLegalSection={vm.deleteLegalSection}
              onSavePaymentAdmin={vm.savePaymentAdmin}
              onDeletePaymentAdmin={vm.deletePaymentAdmin}
              onDeleteAuditLog={vm.deleteAuditLog}
              onClearAuditLogs={vm.clearAuditLogs}
              onUpdateProfessionalSettings={vm.updateProfessionalSettings}
              onCreateSeminar={vm.createSeminar}
              onUpdateSeminar={vm.updateSeminar}
              onDeleteSeminar={vm.deleteSeminar}
              notificationPermission={vm.notificationPermission}
              locationRecord={vm.locationRecord}
              gpsWatching={vm.gpsWatching}
              gpsError={vm.gpsError}
              onEnableNotifications={vm.enableNotifications}
              onSendTestNotification={vm.sendTestNotification}
              onEnableGpsOnce={vm.captureGpsOnce}
              onToggleLiveGpsWatch={vm.toggleGpsWatch}
              onRevokeGps={vm.revokeGps}
              language={vm.language}
              onChangeLanguage={vm.setLanguage}
              onUpdateUserProfile={vm.updateUserProfile}
            />
          ) : (
            <PublicHomeView
              t={vm.t}
              siteContent={vm.siteContent}
              professionals={vm.professionals}
              seminars={vm.seminars}
              resources={vm.resources}
              publishedStaff={vm.publishedStaffProfiles}
              onNavigate={vm.navigate}
              onSelectProfessional={(prof) => vm.setSelectedProfessional(prof)}
              onSelectResource={(res) => vm.setSelectedResource(res)}
              onOpenEmergency={() => vm.setEmergencyModalOpen(true)}
              onOpenAuth={() => vm.openAuth('standard')}
            />
          ))}
      </main>

      {!inWorkspaceShell && (
        <Footer
          activePage={vm.activePage}
          language={vm.language}
          t={vm.t}
          siteContent={vm.siteContent}
          showScrollTop={vm.showScrollTop}
          isInstalled={pwa.isInstalled}
          onInstallApp={pwa.triggerInstall}
          onChangeLanguage={vm.setLanguage}
          onNavigate={vm.navigate}
          onOpenEmergency={() => vm.setEmergencyModalOpen(true)}
          onOpenAuth={() => vm.openAuth('standard')}
          onOpenAdminAuth={() => vm.openAuth('superadmin')}
        />
      )}

      <OfflineNotice isOnline={pwa.isOnline} />

      <PwaInstallBanner
        visible={
          pwa.showFirstVisitBanner &&
          !inWorkspaceShell &&
          !vm.authModalOpen &&
          !permissionsPromptOpen &&
          !vm.isBootLoading
        }
        isIosSafari={pwa.isIosSafari}
        onInstall={pwa.triggerInstall}
        onDismiss={pwa.dismissBanner}
      />

      <DevicePermissionsPromptModal
        open={
          permissionsPromptOpen &&
          !vm.authModalOpen &&
          !vm.emergencyModalOpen &&
          !vm.selectedProfessional &&
          !vm.bookingProfessional &&
          !vm.selectedResource
        }
        notificationPermission={vm.notificationPermission}
        locationRecord={vm.locationRecord}
        gpsWatching={vm.gpsWatching}
        gpsError={vm.gpsError}
        onEnableNotifications={vm.enableNotifications}
        onEnableGpsOnce={vm.captureGpsOnce}
        onToggleLiveGpsWatch={vm.toggleGpsWatch}
        onRevokeGps={vm.revokeGps}
        onClose={handleClosePermissionsPrompt}
      />

      <PwaInstallHelpModal
        open={pwa.showHelpModal}
        isIosSafari={pwa.isIosSafari}
        onClose={pwa.closeHelpModal}
      />

      {vm.statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-50 flex max-w-[380px] items-center gap-3 rounded-[8px] border border-[#b7e2b3] bg-[#173812] px-4 py-3 text-[13px] font-medium text-white shadow-[0_12px_30px_rgba(13,33,11,0.22)] ${
            inWorkspaceShell
              ? 'bottom-20 right-4 left-4 sm:left-auto lg:bottom-6 lg:right-6'
              : 'bottom-6 left-6'
          }`}
        >
          <span className="flex-1 leading-[1.45]">{vm.statusNotice}</span>
          <button
            type="button"
            onClick={vm.dismissNotice}
            aria-label="Dismiss notification"
            className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {vm.authModalOpen && (
        <AuthModal
          variant={vm.authVariant}
          onClose={() => vm.setAuthModalOpen(false)}
          onAuthenticated={vm.signIn}
          onOpenLegalPage={(page) => {
            vm.setAuthModalOpen(false);
            vm.navigate(page);
          }}
        />
      )}

      {vm.selectedProfessional && (
        <ProfessionalDetailModal
          professional={vm.selectedProfessional}
          onClose={() => vm.setSelectedProfessional(null)}
          onBook={(prof) => {
            vm.setSelectedProfessional(null);
            vm.setBookingProfessional(prof);
          }}
        />
      )}

      {vm.bookingProfessional && (
        <AppointmentRequestModal
          professional={vm.bookingProfessional}
          paymentNotice={vm.t.paymentNotice}
          onClose={() => vm.setBookingProfessional(null)}
          onConfirm={vm.requestAppointment}
        />
      )}

      {vm.selectedResource && (
        <ResourceReaderModal
          resource={vm.selectedResource}
          disclaimer={vm.t.educationalDisclaimer}
          isSaved={vm.savedResourceIds.includes(vm.selectedResource.id)}
          onToggleSave={vm.toggleSavedResource}
          onClose={() => vm.setSelectedResource(null)}
        />
      )}

      {vm.emergencyModalOpen && (
        <EmergencyModal
          contacts={vm.emergencyContacts}
          onClose={() => vm.setEmergencyModalOpen(false)}
        />
      )}
    </div>
  );
}
