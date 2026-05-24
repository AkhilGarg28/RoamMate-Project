import React from 'react';
import VerificationForm from '../components/VerificationForm';

export default function VerifyIdentity() {
  return (
    <div className="verify-identity-page-wrapper" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <VerificationForm />
    </div>
  );
}
