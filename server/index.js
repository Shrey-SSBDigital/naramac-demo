const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { connectDatabase, getDatabaseStatus } = require(path.join(__dirname, 'config/db'));
const storeModel = require(path.join(__dirname, 'models/storeInstance'));

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure MongoDB connection & startup hydration run in both local and serverless (Vercel) modes
let initPromise = null;
function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      const connected = await connectDatabase();
      if (connected) {
        await storeModel.syncWithMongoOnStartup();
      }
    })().catch((err) => {
      console.error('[Init] Database initialization error:', err.message);
    });
  }
  return initPromise;
}

app.use('/api', async (req, res, next) => {
  await ensureInitialized();
  next();
});

// Domain MVC API Routes
app.use('/api/farmers', require(path.join(__dirname, 'routes/farmerRoutes')));
app.use('/api/plantations', require(path.join(__dirname, 'routes/plantationRoutes')));
app.use('/api/harvests', require(path.join(__dirname, 'routes/harvestRoutes')));
app.use('/api/supply-chain', require(path.join(__dirname, 'routes/supplyChainRoutes')));
app.use('/api/media', require(path.join(__dirname, 'routes/mediaRoutes')));

// Unified Enterprise & Legacy Routes
app.use('/api/enterprise', require(path.join(__dirname, 'routes/enterpriseRoutes')));
app.use('/api/live-workflow', require(path.join(__dirname, 'routes/liveWorkflowRoutes')));
app.use('/api/stakeholders', require(path.join(__dirname, 'routes/stakeholderRoutes')));
app.use('/api/traceability', require(path.join(__dirname, 'routes/traceabilityRoutes')));
app.use('/api/identifiers', require(path.join(__dirname, 'routes/identifiers')));
app.use('/api/workflow', require(path.join(__dirname, 'routes/workflowRoutes')));
app.use('/api/qr', require(path.join(__dirname, 'routes/qrRoutes')));
app.use('/api/stats', require(path.join(__dirname, 'routes/stats')));
app.use('/api/gis', require(path.join(__dirname, 'routes/gisRoutes')));

// Root Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'NERAMAC Agarwood Supply Chain Traceability System (ASCTS)',
    version: '2.0.0-DEMO',
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString()
  });
});

// Serve frontend build if dist folder exists
const clientDist = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(clientDist, 'index.html'));
    }
    next();
  });
  console.log(`[Static] Serving frontend from ${clientDist}`);
}

// 404 handler for unmatched API routes
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'API route not found' });
});

// Centralized production error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

// Start Server only if run directly
if (require.main === module) {
  ensureInitialized().then(() => {
    const server = app.listen(PORT, () => {
      console.log(`================================================================`);
      console.log(` NERAMAC Agarwood Supply Chain Traceability System (ASCTS)`);
      console.log(` Server & Full Stack Application running on: http://localhost:${PORT}`);
      console.log(`================================================================`);
    });
  });
}

module.exports = app;
