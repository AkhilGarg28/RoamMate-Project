const axios = require('axios');

async function test() {
  try {
    // 1. Register a test user
    const uRnd = Math.floor(Math.random()*10000);
    const regRes = await axios.post('http://localhost:5000/api/auth/register', {
      username: 'testuser' + uRnd,
      email: 'test' + uRnd + '@test.com',
      password: 'password123',
      name: 'Testy Tester'
    });
    const token = regRes.data.token;
    console.log("Got token!", token);

    // 2. Post a trip
    const tripRes = await axios.post('http://localhost:5000/api/trips', {
      title: "Backend Test Trip",
      locationName: "Test City",
      coordinates: { lat: 10, lng: 10 },
      date: "2026-05-05",
      membersCount: 2,
      budget: 500,
      description: "Test description"
    }, {
      headers: { 
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    console.log("TRIP SUCCESS!", tripRes.data);
  } catch (err) {
    if (err.response) {
       console.error("API Error:", err.response.status, err.response.data);
    } else {
       console.error("Network/Other Error:", err.message);
    }
  }
}

test();
