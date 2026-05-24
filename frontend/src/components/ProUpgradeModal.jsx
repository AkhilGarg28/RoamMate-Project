import React from 'react';
export default function ProUpgradeModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.5)', zIndex:999, display:'flex', alignItems:'center', justifyContent:'center'}}>
      <div style={{background:'#111', padding:'2rem', borderRadius:'12px', color:'white'}}>
         <h2>Upgrade to Pro</h2>
         <button onClick={onClose} style={{marginTop:'1rem'}}>Close</button>
      </div>
    </div>
  )
}
