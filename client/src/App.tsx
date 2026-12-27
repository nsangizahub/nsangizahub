import { lazy, Suspense, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useNsangizaViewModel } from './viewmodels/useNsangizaViewModel';
import { Preloader, RouteProgressBar } from './views/components/Preloader';
import { Header } from './views/components/Header';
import { LanguageSwitcher } from './views/components/LanguageSwitcher';
import { Footer } from './views/components/Footer';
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
  applyDocumentLanguage,
  applyOgMetaTags,
  DEFAULT_OG_IMAGE_PATH,
} from './services/shareLinks';
import {
  applyPageStructuredData,
  buildPageStructuredData,
  INDEXABLE_ROBOTS,
  NOINDEX_ROBOTS,
  PAGE_SEO,
} from './services/seo';
import { absoluteSiteUrl, pathForPage } from './services/routes';

const PublicHomeView = lazy(() =>
  import('./views/PublicHomeView').then((module) => ({ default: module.PublicHomeView }))
);
const AboutView = lazy(() =>
  import('./views/PublicSubpages').then((module) => ({ default: module.AboutView }))
);
const ServicesPageView = lazy(() =>
  import('./views/PublicSubpages').then((module) => ({ default: module.ServicesPageView }))
);
const DirectoryView = lazy(() =>
  import('./views/DirectoryView').then((module) => ({ default: module.DirectoryView }))
);
const LearningHubView = lazy(() =>
  import('./views/LearningHubView').then((module) => ({ default: module.LearningHubView }))
);
const PrivacyPolicyView = lazy(() =>
  import('./views/LegalPages').then((module) => ({ default: module.PrivacyPolicyView }))
);
const TermsView = lazy(() =>
  import('./views/LegalPages').then((module) => ({ default: module.TermsView }))
);
const WorkspacesView = lazy(() =>
  import('./views/WorkspacesView').then((module) => ({ default: module.WorkspacesView }))
);
const AuthModal = lazy(() =>
  import('./views/components/AuthModal').then((module) => ({ default: module.AuthModal }))
);
const AppointmentRequestModal = lazy(() =>
  import('./views/components/Modals').then((module) => ({
    default: module.AppointmentRequestModal,
  }))
);
const EmergencyModal = lazy(() =>
  import('./views/components/Modals').then((module) => ({ default: module.EmergencyModal }))
);
const ProfessionalDetailModal = lazy(() =>
  import('./views/components/Modals').then((module) => ({
    default: module.ProfessionalDetailModal,
  }))
);
const ResourceReaderModal = lazy(() =>
  import('./views/components/Modals').then((module) => ({
    default: module.ResourceReaderModal,
  }))
);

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
    applyDocumentLanguage(vm.language);
  }, [vm.language]);

  useEffect(() => {
    if (vm.selectedResource || vm.selectedProfessional) return;
    const seo = PAGE_SEO[vm.activePage] ?? PAGE_SEO.home;
    const canonicalUrl = absoluteSiteUrl(pathForPage(vm.activePage));
    applyOgMetaTags({
      title: seo.title,
      description: seo.description,
      imageUrl: DEFAULT_OG_IMAGE_PATH,
      url: canonicalUrl,
      type: 'website',
      language: vm.language,
      robots: seo.indexable ? INDEXABLE_ROBOTS : NOINDEX_ROBOTS,
    });
    applyPageStructuredData(
      buildPageStructuredData({
        pageId: vm.activePage,
        title: seo.title,
        description: seo.description,
        url: canonicalUrl,
        language: vm.language,
      })
    );
  }, [
    vm.activePage,
    vm.language,
    vm.selectedResource,
    vm.selectedProfessional,
  ]);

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
          language: vm.language,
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
          language: vm.language,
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
          language: vm.language,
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
          language: vm.language,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (vm.activePage === 'workspace') return;
    if (vm.selectedResource) {
      applyPageStructuredData(null);
      applyOgMetaTags({
        title: `${vm.selectedResource.title} | Nsangiza Hub`,
        description: vm.selectedResource.excerpt,
        imageUrl: vm.selectedResource.imageUrl,
        url: absoluteSiteUrl(`/?resource=${encodeURIComponent(vm.selectedResource.id)}`),
        type: 'article',
        language: vm.language,
      });
    } else if (vm.selectedProfessional) {
      applyPageStructuredData(null);
      applyOgMetaTags({
        title: `${vm.selectedProfessional.name} | Nsangiza Hub`,
        description: vm.selectedProfessional.biography,
        imageUrl: vm.selectedProfessional.imageUrl,
        url: absoluteSiteUrl(`/?pro=${encodeURIComponent(vm.selectedProfessional.id)}`),
        type: 'profile',
        language: vm.language,
      });
    }
  }, [vm.activePage, vm.selectedResource, vm.selectedProfessional, vm.language]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0d210b]">
      <Preloader visible={vm.isBootLoading} fading={vm.isBootFading} />
      <RouteProgressBar active={vm.isNavigating} transitionKey={vm.routeLoaderKey} />

      {!inWorkspaceShell && (
        <>
          <Header
            activePage={vm.activePage}
            session={vm.session}
            t={vm.t}
            onNavigate={vm.navigate}
            onOpenAuth={() => vm.openAuth('standard')}
          />
          <LanguageSwitcher
            variant="strip"
            language={vm.language}
            onChangeLanguage={vm.setLanguage}
          />
        </>
      )}

      <main
        key={vm.activePage}
        className={inWorkspaceShell ? 'flex-1' : 'flex-1 animate-hero-enter'}
      >
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-[50vh] items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="h-6 w-6 animate-spin rounded-full border-[3px] border-[#d9ecd7] border-t-[#5db14d]"
              />
              <span className="sr-only">Loading page</span>
            </div>
          }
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
            publishedStaff={vm.publishedStaffProfiles}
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
              superAdminRegistrationOpen={vm.superAdminRegistrationOpen}
              onUpdateSuperAdminRegistration={vm.updateSuperAdminRegistration}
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
        </Suspense>
      </main>

      {!inWorkspaceShell && (
        <>
          <LanguageSwitcher
            variant="rail"
            language={vm.language}
            onChangeLanguage={vm.setLanguage}
          />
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
            onOpenAdminAuth={() => vm.openAuth('superadmin')}
          />
        </>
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

      <Suspense fallback={null}>
        {vm.authModalOpen && (
          <AuthModal
            variant={vm.authVariant}
            superAdminRegistrationOpen={vm.superAdminRegistrationOpen}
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
      </Suspense>
    </div>
  );
}
