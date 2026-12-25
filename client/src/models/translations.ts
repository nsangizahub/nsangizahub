import type { LanguageCode } from './nsangizaModels';

export interface TranslationPack {
  navHome: string;
  navAbout: string;
  navServices: string;
  navDirectory: string;
  navResources: string;
  signIn: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  pillarTitle: string;
  pillarSubtitle: string;
  mentalHealthTitle: string;
  businessTitle: string;
  educationalDisclaimer: string;
  emergencyLabel: string;
  paymentNotice: string;
  staffEmptyTitle: string;
  staffEmptyBody: string;
  subscribeHeading: string;
  subscribeBtn: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationPack> = {
  en: {
    navHome: 'Home',
    navAbout: 'About',
    navServices: 'Services',
    navDirectory: 'Directory',
    navResources: 'Resources',
    signIn: 'Sign In',
    heroEyebrow: 'Rwanda-focused support & development',
    heroTitle: 'Your Safe Space to Talk, Grow & Thrive',
    heroSubtitle:
      'Confidential psychological support and mental-health care alongside practical business counselling for entrepreneurs and growing organisations.',
    heroPrimaryCta: 'Find Mental Health Support',
    heroSecondaryCta: 'Business Advisory',
    pillarTitle: 'Two focused pillars, one safe platform',
    pillarSubtitle:
      '80% of Nsangiza Hub is dedicated to psychological support and mental wellbeing, paired with structured business development guidance.',
    mentalHealthTitle: 'Psychological Support & Mental Health',
    businessTitle: 'Business Counselling & Development',
    educationalDisclaimer:
      'Educational materials are for learning and awareness only and do not constitute clinical diagnosis, therapy, or medical treatment.',
    emergencyLabel: 'Rwanda Emergency Support',
    paymentNotice:
      'Consultation requests are confirmed securely once both you and your professional verify the payment reference.',
    staffEmptyTitle: 'No published team profiles yet',
    staffEmptyBody:
      'Only administrator-published staff profiles appear on the public site. Sign in as an administrator to publish profiles.',
    subscribeHeading: 'Subscribe for wellbeing & growth updates',
    subscribeBtn: 'Subscribe',
  },
  rw: {
    navHome: 'Ahabanza',
    navAbout: 'Ibyacu',
    navServices: 'Serivisi',
    navDirectory: 'Inzobere',
    navResources: 'Amasomo',
    signIn: 'Injira',
    heroEyebrow: 'Ubufasha n’iterambere mu Rwanda',
    heroTitle: 'Ahantu h’Umutekano ho Kuganira, Gukura no Gutera Imbere',
    heroSubtitle:
      'Ubufasha mu by’amarangamutima n’ubuzima bwo mu mutwe butangirwa mu ibanga, hamwe n’ubujyanama bw’ubucuruzi ku bashoramari n’ibigo bikura.',
    heroPrimaryCta: 'Shaka Inzobere mu Mutwe',
    heroSecondaryCta: 'Ubujyanama bw’Ubucuruzi',
    pillarTitle: 'Inkingi ebyiri z’ingenzi ku rubuga rumwe',
    pillarSubtitle:
      '80% ya Nsangiza Hub yibanda ku bufasha bwo mu mutwe n’imibereho myiza, ikunganirwa n’ubujyanama bw’iterambere ry’ubucuruzi.',
    mentalHealthTitle: 'Ubufasha mu Buzima bwo mu Mutwe',
    businessTitle: 'Ubujyanama n’Iterambere ry’Ubucuruzi',
    educationalDisclaimer:
      'Amasomo n’inkuru byigisha bigamije gutanga ubumenyi gusa; ntibisimbura isuzuma cyangwa ubuvuzi bw’inzobere.',
    emergencyLabel: 'Ubutabazi bwihuse mu Rwanda',
    paymentNotice:
      'Ubusabe bwa serivisi bwemezwa neza nyuma y’uko wowe n’inzobere yawe mwembi mwemeje icyemezo cy’ubwishyu.',
    staffEmptyTitle: 'Nta makuru y’abakozi yatangajwe',
    staffEmptyBody:
      'Abakozi bemejwe n’umuyobozi gusa ni bo bagaragara ku rubuga rusange.',
    subscribeHeading: 'Iyandikishe ku makuru y’ubuzima n’iterambere',
    subscribeBtn: 'Iyandikishe',
  },
  fr: {
    navHome: 'Accueil',
    navAbout: 'À propos',
    navServices: 'Services',
    navDirectory: 'Annuaire',
    navResources: 'Ressources',
    signIn: 'Connexion',
    heroEyebrow: 'Accompagnement & développement au Rwanda',
    heroTitle: 'Votre espace sûr pour parler, grandir et vous épanouir',
    heroSubtitle:
      'Soutien psychologique confidentiel et accompagnement en santé mentale, complétés par du conseil en développement d’entreprise.',
    heroPrimaryCta: 'Soutien en santé mentale',
    heroSecondaryCta: 'Conseil aux entreprises',
    pillarTitle: 'Deux piliers essentiels, une plateforme sûre',
    pillarSubtitle:
      '80 % de Nsangiza Hub est dédié au soutien psychologique et au bien-être mental, aux côtés d’un accompagnement entrepreneurial structuré.',
    mentalHealthTitle: 'Soutien Psychologique & Santé Mentale',
    businessTitle: 'Conseil & Développement d’Entreprise',
    educationalDisclaimer:
      'Les contenus éducatifs sont uniquement informatifs et ne remplacent ni un diagnostic clinique ni un traitement médical.',
    emergencyLabel: 'Urgences au Rwanda',
    paymentNotice:
      'Chaque demande de consultation est validée une fois le justificatif de paiement confirmé par vous et votre professionnel.',
    staffEmptyTitle: 'Aucun profil d’équipe publié',
    staffEmptyBody:
      'Seuls les profils publiés par un administrateur s’affichent sur la page publique.',
    subscribeHeading: 'Recevez nos ressources bien-être et business',
    subscribeBtn: 'S’abonner',
  },
};
