async function test() {
  try {
    // 1. Register a test user
    const uRnd = Math.floor(Math.random()*10000);
    const regRes = await fetch('http://localhost:5000/api/auth/register', {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: 'testuser' + uRnd,
        email: 'test' + uRnd + '@test.com',
        password: 'password123',
        name: 'Testy Tester'
      })
    });
    
    if (!regRes.ok) throw new Error("Reg Failed");
    const regData = await regRes.json();
    const token = regData.token;
    console.log("Got token!");

    // 2. Post a trip
    const tripRes = await fetch('http://localhost:5000/api/trips', {
      method: "POST",
      headers: { 
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "Backend Test Trip",
        locationName: "Test City",
        coordinates: { lat: 10, lng: 10 },
        date: "2026-05-05",
        membersCount: 2,
        budget: 500,
        description: "Test description"
      })
    });

    const tripData = await tripRes.json();
    console.log("TRIP STATUS:", tripRes.status);
    console.log("TRIP DATA:", tripData);
  } catch (err) {
    console.error(err);
  }
}

test();
