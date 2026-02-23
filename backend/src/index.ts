import app from './app';
import config from './config/env';
import { testAuth } from './middleware/testAuth';
import { startNotificationCron, startDailyResetCron } from './services/notificationService';

import onboardingRoutes from './routes/onboardingRoutes';
import lifeStageRoutes from './routes/lifeStageRoutes';
import tasteDiscoveryRoutes from './routes/tasteDiscoveryRoutes';
import enhancedTasteRoutes from './routes/enhancedTasteRoutes';
import geminiRoutes from './routes/geminiRoutes';

app.use('/api/onboarding', testAuth, onboardingRoutes);
app.use('/api/lifestage', testAuth, lifeStageRoutes);
app.use('/api/taste', testAuth, tasteDiscoveryRoutes);
app.use('/api/taste-enhanced', testAuth, enhancedTasteRoutes);
app.use('/api/gemini', testAuth, geminiRoutes);

const PORT = config.port;

app.listen(PORT, () => {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Health & Budget Guardian — Backend');
  console.log(`  Running on http://localhost:${PORT}`);
  console.log(`  Environment: ${config.nodeEnv}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Start background jobs
  startNotificationCron(30);  // Scan every 30 minutes
  startDailyResetCron();      // Midnight usage reset
});
