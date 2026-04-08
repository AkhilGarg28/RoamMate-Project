async function testLogin() {
  try {
    const res = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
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

testLogin();
