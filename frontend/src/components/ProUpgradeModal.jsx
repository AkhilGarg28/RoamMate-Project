import React, { useEffect } from 'react';
import './ProUpgradeModal.css';

const PRO_PERKS = [
  'Unlimited trips, no monthly cap',
  'Advanced AI matching & itinerary tools',
  'Priority support and the Pro badge',
];

export default function ProUpgradeModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="pro-upgrade-backdrop" onClick={onClose}>
      <div
        className="pro-upgrade-card"
        role="dialog"
        aria-modal="true"
        aria-label="Upgrade to Pro"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pro-upgrade-glow" aria-hidden="true" />
        <span className="pro-upgrade-badge" aria-hidden="true">
          <span className="material-symbols-outlined">workspace_premium</span>
        </span>
        <p className="section-eyebrow pro-upgrade-eyebrow">RoamMate Pro</p>
        <h2 className="pro-upgrade-title">Upgrade to Pro</h2>
        <p className="pro-upgrade-copy">
          Travel further, plan smarter — the whole atlas, unlocked.
        </p>
        <ul className="pro-upgrade-perks">
          {PRO_PERKS.map((perk) => (
            <li key={perk}>
              <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
              {perk}
            </li>
          ))}
        </ul>
        <div className="pro-upgrade-actions">
          <a className="btn-primary pro-upgrade-cta" href="/subscription">
            View Plans
          </a>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
