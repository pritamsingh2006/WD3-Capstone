// Usage:  cd server && npm run seed        (or from the repo root: npm run seed)
// Creates (or resets) the demo account and fills it with 6 months of sample data.
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });

const { default: connectDB } = await import('./config/db.js');
const { default: User } = await import('./models/User.js');
const { resetDemoData, DEMO_EMAIL, DEMO_PASSWORD } = await import('./seed/demoData.js');

try {
  await connectDB();
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) user = await User.create({ name: 'Demo User', email: DEMO_EMAIL, password: DEMO_PASSWORD });
  const counts = await resetDemoData(user._id);
  console.log(`Seeded ${counts.transactions} transactions and ${counts.budgets} budgets.`);
  console.log(`Login with  ${DEMO_EMAIL}  /  ${DEMO_PASSWORD}`);
} catch (e) {
  console.error('Seeding failed:', e.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
