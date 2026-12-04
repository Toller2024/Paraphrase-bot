import React from 'react';
import ReactDOM from 'react-dom/client';
import TranslationResults from './components/translationresults'; // This imports your vacuum page! 🐾

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <TranslationResults />
  </React.StrictMode>
);
