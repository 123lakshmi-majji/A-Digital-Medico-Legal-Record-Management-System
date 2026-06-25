import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import HttpApi from 'i18next-http-backend';
// import LanguageDetector from 'i18next-browser-languagedetector';

i18n
  .use(HttpApi)

  // Temporarily disabled because Google Translate
  // will handle language switching
  // .use(LanguageDetector)

  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: false,

    interpolation: {
      escapeValue: false,
    },

    backend: {
      loadPath: '/locales/{{lng}}/translation.json',
    },

    // Temporarily disabled
    /*
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
    */
  });

export default i18n;
