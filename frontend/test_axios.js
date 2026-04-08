import axios from 'axios';

const API_URL = 'http://localhost:5000/api/auth';

async function testFrontendSignup() {
  try {
    const payload = {
      username: 'test_frontend_' + Date.now(),
      email: 'frontend_' + Date.now() + '@example.com',
      password: 'password123'
    };
    const res = await axios.post(`${API_URL}/signup`, payload);
    console.log('Success!', res.data);
  } catch (err) {
    if (err.response) {
      console.log('Error from Server:', err.response.data);
    } else {
      console.log('No Response Error:', err.message);
    }
  }
}

testFrontendSignup();
