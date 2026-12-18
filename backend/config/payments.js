// Central gate for demo payments.
//
// There is no real payment provider connected yet, so granting Pro must
// never happen by default — and must never happen in production at all.
// Demo upgrades are only possible when a developer explicitly opts in for
// local work by setting ALLOW_DEMO_PAYMENTS=true outside production.
function demoPaymentsEnabled() {
  return (
    process.env.ALLOW_DEMO_PAYMENTS === 'true' &&
    process.env.NODE_ENV !== 'production'
  );
}

// Shared 503 response for every endpoint that would otherwise grant Pro.
function paymentsUnavailable(res) {
  return res.status(503).json({
    success: false,
    error:
      'Payments are not configured yet. Pro upgrades are unavailable until a payment provider is connected.',
  });
}

module.exports = { demoPaymentsEnabled, paymentsUnavailable };
