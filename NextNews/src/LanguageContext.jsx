// src/LanguageContext.jsx
import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { translations } from './translations';
import { LanguageContext } from './useLanguage';

const languageKey = 'nextnews-language';

function savedLanguage() {
  try {
    const language = localStorage.getItem(languageKey);
    return Object.hasOwn(translations, language) ? language : 'english';
  } catch {
    return 'english';
  }
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(savedLanguage);

  useEffect(() => {
    try {
      localStorage.setItem(languageKey, language);
    } catch {
      // The selected language still applies for this page session.
    }
  }, [language]);

  // The 't' function grabs the translated word based on the current language
  const t = (key) => {
    return translations[language]?.[key] || translations['english'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

LanguageProvider.propTypes = { children: PropTypes.node.isRequired };
