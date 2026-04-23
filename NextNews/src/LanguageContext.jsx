// src/LanguageContext.jsx
import { useState } from 'react';
import PropTypes from 'prop-types';
import { translations } from './translations';
import { LanguageContext } from './useLanguage';

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('english'); // Default language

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
