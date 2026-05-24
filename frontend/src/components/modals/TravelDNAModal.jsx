import React from 'react';
import TravelDNAQuiz from '../../pages/TravelDNAQuiz';

export default function TravelDNAModal({ open }) {
  if (!open) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'var(--bg-primary, #ffffff)',
      zIndex: 9999,
      overflowY: 'auto'
    }}>
      <TravelDNAQuiz />
    </div>
  );
}
