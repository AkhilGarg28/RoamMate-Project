const cron = require('node-cron');
const Trip = require('../models/Trip');

// Runs daily at midnight server time: '0 0 * * *'
function startCronJobs() {
  cron.schedule('0 0 * * *', async () => {
    try {
      console.log('Running daily cleanup job: marking expired trips as completed...');
      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0); // Start of today

      const result = await Trip.updateMany(
        { date: { $lt: currentDate }, status: 'active' },
        { $set: { status: 'completed' } }
      );
      console.log(`Cleanup complete: marked ${result.modifiedCount} expired trips as completed.`);
    } catch (error) {
      console.error('Error executing trip cleanup cron job:', error);
    }
  });
  console.log('Cron Job Initialized: Daily Trip Cleanup.');
}

module.exports = startCronJobs;
