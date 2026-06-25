import React, { useState, useRef, useEffect } from 'react';
import { Globe } from 'lucide-react';

const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'ta', name: 'தமிழ்' },
];

const LanguageSwitcher = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState(
    localStorage.getItem('selectedLanguage') || 'English'
  );

  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const triggerGoogleTranslate = (langCode) => {
    const attemptTranslation = () => {
      const combo = document.querySelector('.goog-te-combo');

      if (combo) {
        combo.value = langCode;
        combo.dispatchEvent(new Event('change'));

        const selected = languages.find(
          (lang) => lang.code === langCode
        );

        if (selected) {
          setCurrentLang(selected.name);
          localStorage.setItem(
            'selectedLanguage',
            selected.name
          );
        }

        return true;
      }

      return false;
    };

    if (!attemptTranslation()) {
      let tries = 0;

      const interval = setInterval(() => {
        tries++;

        if (attemptTranslation() || tries > 20) {
          clearInterval(interval);
        }
      }, 500);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-white/80 backdrop-blur-sm border border-slate-200 shadow-sm hover:bg-white transition"
      >
        <Globe className="h-4 w-4 text-slate-600" />
        <span>{currentLang}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-44 rounded-md bg-white shadow-lg ring-1 ring-black/5 z-50">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => {
                triggerGoogleTranslate(lang.code);
                setIsOpen(false);
              }}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-slate-50"
            >
              {lang.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
