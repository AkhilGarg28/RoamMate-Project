fetch("http://localhost:5000/api/trips", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    // We don't have a valid auth token to test with easily without logging in.
    // Wait, let's just bypass verifyToken for a moment or login.
  }
})
