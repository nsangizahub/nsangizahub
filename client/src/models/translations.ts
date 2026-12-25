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
  mentalHealthDescription: string;
  businessTitle: string;
  businessDescription: string;
  seminarsEyebrow: string;
  seminarsTitle: string;
  teamHeading: string;
  teamSubtitle: string;
  ctaTitle: string;
  ctaSubtitle: string;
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
    mentalHealthDescription:
      'Confidential counselling, psychological support, and practical wellbeing guidance from verified mental-health professionals across Rwanda.',
    businessTitle: 'Business Counselling & Development',
    businessDescription:
      'Structured business counselling, feasibility review, and growth planning for entrepreneurs and organisations.',
    seminarsEyebrow: 'Seminars & Collective Classes',
    seminarsTitle: 'Learn, reflect, and grow together',
    teamHeading: 'Nsangiza Hub Team',
    teamSubtitle: 'Meet the people behind Nsangiza Hub and our published specialists.',
    ctaTitle: 'Take a grounded next step toward support and growth',
    ctaSubtitle:
      'Find the right professional, explore practical resources, or create an account to book a confidential session.',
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
    mentalHealthDescription:
      'Ubujyanama bw’ibanga, ubufasha bwo mu mutwe n’ubuyobozi bufatika bw’imibereho myiza bitangwa n’inzobere zemejwe mu Rwanda.',
    businessTitle: 'Ubujyanama n’Iterambere ry’Ubucuruzi',
    businessDescription:
      'Ubujyanama bw’ubucuruzi bwateguwe, isuzuma ry’ishingiro ry’umushinga n’igenamigambi ry’iterambere ku bashoramari n’ibigo.',
    seminarsEyebrow: 'Inama n’amasomo rusange',
    seminarsTitle: 'Kwiga, gutekereza no gukura hamwe',
    teamHeading: 'Itsinda rya Nsangiza Hub',
    teamSubtitle: 'Menya abakozi ba Nsangiza Hub n’inzobere zacu zatangajwe.',
    ctaTitle: 'Tera intambwe iboneye y’ubufasha n’iterambere',
    ctaSubtitle:
      'Shaka inzobere ikwiye, soma amasomo afatika, cyangwa fungura konti ngo utegure ikiganiro cy’ibanga.',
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
    mentalHealthDescription:
      'Écoute confidentielle, soutien psychologique et conseils pratiques en bien-être dispensés par des professionnels de la santé mentale vérifiés au Rwanda.',
    businessTitle: 'Conseil & Développement d’Entreprise',
    businessDescription:
      'Conseil structuré en entreprise, analyse de faisabilité et planification de croissance pour entrepreneurs et organisations.',
    seminarsEyebrow: 'Séminaires & ateliers collectifs',
    seminarsTitle: 'Apprendre, réfléchir et grandir ensemble',
    teamHeading: 'Équipe Nsangiza Hub',
    teamSubtitle: 'Découvrez l’équipe Nsangiza Hub et nos spécialistes publiés.',
    ctaTitle: 'Faites un pas concret vers le soutien et la croissance',
    ctaSubtitle:
      'Trouvez le bon professionnel, explorez des ressources pratiques ou créez un compte pour réserver une séance confidentielle.',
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
