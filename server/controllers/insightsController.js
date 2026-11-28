const FoodDiaryEntry = require('../models/FoodDiaryEntry');
const Medicine = require('../models/Medicine');
const MedicineLog = require('../models/MedicineLog');
const MonthlyGroceryPlan = require('../models/MonthlyGroceryPlan');
const User = require('../models/User');

const getCurrentMonthStr = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

/**
 * @desc    Get real weekly wellness insights and habit correlation for authenticated user
 * @route   GET /api/insights/weekly
 * @access  Private
 */
const getWeeklyInsights = async (req, res) => {
  try {
    const userId = req.user._id;

    // Build array of past 7 days (including today)
    const dateObjects = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      dateObjects.push({
        dateStr: d.toISOString().slice(0, 10),
        dayLabel: d.toLocaleDateString('en-US', { weekday: 'short' }),
      });
    }
    const dateStrings = dateObjects.map((d) => d.dateStr);

    // Parallel fetch of real user data from MongoDB Atlas
    const [foodEntries, medicineLogs, activeMedicines, groceryPlan, userDoc] = await Promise.all([
      FoodDiaryEntry.find({ user: userId, date: { $in: dateStrings } }).lean(),
      MedicineLog.find({ user: userId, date: { $in: dateStrings } }).lean(),
      Medicine.find({ user: userId, isActive: true }).lean(),
      MonthlyGroceryPlan.findOne({ user: userId, month: getCurrentMonthStr() }).lean(),
      User.findById(userId).select('preferences').lean(),
    ]);

    const weeklyBudget = userDoc?.preferences?.weeklyBudget || 2500;
    const calorieTarget = userDoc?.preferences?.calorieTarget || 2000;
    const activeMedCount = activeMedicines.length;
    const totalDailyScheduledDoses = activeMedicines.reduce(
      (sum, m) => sum + (Array.isArray(m.schedules) && m.schedules.length > 0 ? m.schedules.length : 1),
      0
    );

    // Index entries and logs by date
    const foodsByDate = {};
    foodEntries.forEach((entry) => {
      if (!foodsByDate[entry.date]) foodsByDate[entry.date] = [];
      foodsByDate[entry.date].push(entry);
    });

    const logsByDate = {};
    medicineLogs.forEach((log) => {
      if (!logsByDate[log.date]) logsByDate[log.date] = [];
      logsByDate[log.date].push(log);
    });

    // Compute daily metrics for each of the 7 days
    const dailyHabits = dateObjects.map(({ dateStr, dayLabel }) => {
      const dayFoods = foodsByDate[dateStr] || [];
      const dayLogs = logsByDate[dateStr] || [];

      const mealsLogged = dayFoods.length;
      const caloriesLogged = dayFoods.reduce((sum, e) => sum + (e.calories || 0), 0);
      const medsTaken = dayLogs.filter((l) => l.status === 'taken').length;
      const medsScheduled = Math.max(1, totalDailyScheduledDoses || activeMedCount);

      let score = 0;
      const hasFoodActivity = mealsLogged > 0;
      const hasMedActivity = activeMedCount > 0;

      if (!hasFoodActivity && medsTaken === 0) {
        score = 0;
      } else if (hasFoodActivity && hasMedActivity) {
        // 50% nutrition, 50% medication
        const mealPoints = Math.min(50, mealsLogged * 20);
        const medPoints = Math.min(50, Math.round((medsTaken / Math.max(1, medsScheduled)) * 50));
        score = Math.min(100, mealPoints + medPoints);
      } else if (hasFoodActivity) {
        // 100% nutrition
        score = Math.min(100, mealsLogged * 35);
      } else if (medsTaken > 0) {
        // 100% medication
        score = Math.min(100, Math.round((medsTaken / Math.max(1, medsScheduled)) * 100));
      }

      return {
        day: dayLabel,
        date: dateStr,
        score,
        mealsLogged,
        caloriesLogged,
        medsTaken,
        medsScheduled,
        isComplete: score >= 60,
      };
    });

    const totalMealsLogged = dailyHabits.reduce((acc, d) => acc + d.mealsLogged, 0);
    const totalDosesTaken = dailyHabits.reduce((acc, d) => acc + d.medsTaken, 0);
    const totalDosesScheduled = activeMedCount * 7;
    const activeDaysCount = dailyHabits.filter((d) => d.mealsLogged > 0 || d.medsTaken > 0).length;

    const averageWeeklyScore =
      activeDaysCount > 0
        ? Math.round(dailyHabits.reduce((acc, d) => acc + d.score, 0) / 7)
        : 0;

    const medAdherenceRate =
      totalDosesScheduled > 0
        ? Math.round((totalDosesTaken / totalDosesScheduled) * 100)
        : totalDosesTaken > 0
        ? 100
        : 0;

    const grocerySpent =
      groceryPlan?.summary?.totalActualSpent ||
      groceryPlan?.summary?.totalEstimatedCost ||
      0;

    const hasLoggedActivity = totalMealsLogged > 0 || totalDosesTaken > 0;

    // Formulate honest, data-driven reflections
    const reflections = [];
    if (!hasLoggedActivity) {
      reflections.push({
        icon: '🥗',
        title: 'Start Logging to Generate Insights',
        text: 'Record your meals in the Food Diary and confirm your medication schedule to unlock live weekly adherence trends and personalized nutrition correlations.',
      });
    } else {
      if (totalMealsLogged > 0) {
        const totalCalories = dailyHabits.reduce((acc, d) => acc + d.caloriesLogged, 0);
        const avgCalories = Math.round(totalCalories / Math.max(1, activeDaysCount));
        reflections.push({
          icon: '🥑',
          title: 'Nutritional Intake Pattern',
          text: `You have logged ${totalMealsLogged} meal${totalMealsLogged > 1 ? 's' : ''} across ${activeDaysCount} active day${activeDaysCount > 1 ? 's' : ''}, averaging ~${avgCalories} kcal on logged days toward your ${calorieTarget} kcal target.`,
        });
      }

      if (totalDosesTaken > 0) {
        reflections.push({
          icon: '💊',
          title: 'Medication & Supplement Routine',
          text: `You confirmed ${totalDosesTaken} of ${totalDosesScheduled} scheduled doses this week (${medAdherenceRate}% adherence rate).`,
        });
      }

      if (groceryPlan) {
        reflections.push({
          icon: '🛒',
          title: 'Grocery Budget Synchronization',
          text: `Current grocery plan allocation is ₹${grocerySpent.toLocaleString('en-IN')} against your ₹${weeklyBudget.toLocaleString('en-IN')} weekly target.`,
        });
      }
    }

    return res.status(200).json({
      success: true,
      hasLoggedActivity,
      averageWeeklyScore,
      activeDaysCount,
      totalMealsLogged,
      totalDosesTaken,
      totalDosesScheduled,
      medAdherenceRate,
      weeklyBudget,
      calorieTarget,
      grocerySpent,
      dailyHabits,
      reflections,
    });
  } catch (error) {
    console.error('[Insights Controller Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to compile weekly insights',
    });
  }
};

module.exports = {
  getWeeklyInsights,
};
