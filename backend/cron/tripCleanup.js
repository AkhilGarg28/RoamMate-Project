const cron = require('node-cron');
const Trip = require('../models/Trip');

// Runs daily at midnight server time: '0 0 * * *'
function startCronJobs() {
  cron.schedule('0 0 * * *', async () => {
    try {
      console.log('Running daily cleanup job: archiving expired trips...');
      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0); // Start of today

      const result = await Trip.updateMany(
        { date: { $lt: currentDate }, status: { $ne: 'archived' } },
        { $set: { status: 'archived' } }
      );
      console.log(`Cleanup complete: archived ${result.modifiedCount} expired trips.`);
    } catch (error) {
      console.error('Error executing trip cleanup cron job:', error);
    }
  });
  console.log('Cron Job Initialized: Daily Trip Archiving.');
}

module.exports = startCronJobs;
