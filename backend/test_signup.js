async function testSignup() {
  try {
    const res = await fetch('http://localhost:5000/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'testuser' + Date.now(),
        email: 'test' + Date.now() + '@example.com',
        password: 'mypassword'
      })
    });
    
    if (!res.ok) {
      console.error('Error Status:', res.status);
      const text = await res.text();
      console.error('Error Body:', text);
    } else {
      console.log('Success:', await res.json());
    }
  } catch (err) {
    console.error('Network/Other Error:', err.message);
  }
}

testSignup();
