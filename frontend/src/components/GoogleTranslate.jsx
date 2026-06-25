import { useEffect } from 'react';

const GoogleTranslate = () => {
  useEffect(() => {
    const addScript = () => {
      if (document.getElementById('google-translate-script')) return;

      const script = document.createElement('script');

      script.id = 'google-translate-script';
      script.src =
        'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';

      script.async = true;

      document.body.appendChild(script);
    };

    window.googleTranslateElementInit = () => {
      if (
        window.google &&
        window.google.translate &&
        window.google.translate.TranslateElement
      ) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            autoDisplay: false,
            includedLanguages:
              'en,te,hi,ta,kn,ml,bn,gu,mr,pa,ur,or,as,ar,fr,de,es,zh-CN,ja,ko,ru',
          },
          'google_translate_element'
        );
      }
    };

    addScript();
  }, []);

  return (
    <div
      id="google_translate_element"
      style={{
        display: 'none',
      }}
    />
  );
};

export default GoogleTranslate;
