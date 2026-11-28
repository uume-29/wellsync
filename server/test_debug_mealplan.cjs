const dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });
const mongoose = require('mongoose');
const connectDB = require('./config/db');

async function main() {
  await connectDB();
  const MealPlan = require('./models/MealPlan');
  const User = require('./models/User');
  const { getCurrentMealPlan, generateNewMealPlan } = require('./controllers/mealPlanController');

  const users = await User.find().select('name email _id preferences');
  console.log('Total users:', users.length);

  for (const user of users) {
    const plansCount = await MealPlan.countDocuments({ user: user._id });
    console.log(`\nTesting user ${user.email} (Plans in DB: ${plansCount})`);

    const req = { user };
    let resStatus = null;
    let resData = null;
    const res = {
      status(s) {
        resStatus = s;
        return this;
      },
      json(d) {
        resData = d;
        return this;
      }
    };

    try {
      await getCurrentMealPlan(req, res);
      console.log(`Status: ${resStatus}, Success: ${resData?.success}, Days: ${resData?.plan?.days?.length}, Message: ${resData?.message || 'OK'}`);
    } catch (e) {
      console.error(`Threw error:`, e);
    }
  }

  await mongoose.disconnect();
}

main().catch(console.error);
