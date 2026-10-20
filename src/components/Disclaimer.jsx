import React from 'react';
import { useApp } from '../App.jsx';

export default function Disclaimer() {
  const { t } = useApp();
  return (
    <footer className="disclaimer" role="note">
      <strong>⚕ {t('disclaimer.short')}</strong> <span>{t('disclaimer.emergency')}</span>
    </footer>
  );
}

export function VetGate({ children }) {
  const { t } = useApp();
  return (
    <div className="vet-gate" role="alert">
      <strong>{t('disclaimer.long')}</strong>
      {children}
    </div>
  );
}
