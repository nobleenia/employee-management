const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const path = require('path');

const app = express();

const authenticate = require('./middleware/auth');

app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.json());
app.use(cookieParser());

const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const departmentRoutes = require('./routes/departments');
const employeeRoutes = require('./routes/employees');
const authRoutes = require('./routes/auth');
const documentRoutes = require('./routes/documents');
const adminRoutes = require('./routes/admin');
const dashboardRoutes = require('./routes/dashboard');
const leaveRequestRoutes = require('./routes/leave-requests');

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/employees', authenticate, employeeRoutes);
app.use('/api/dashboard', authenticate, dashboardRoutes);
app.use('/api/leave-requests', authenticate, leaveRequestRoutes);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Employee management app is running"
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((req, res, next) => {
  if (req.accepts('html')) {
    res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
  } else {
    res.status(404).json({ error: 'Not found' });
  }
});

const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

async function startServer() {
  const missingEnv = [];

  if (!process.env.MONGO_URI) missingEnv.push('MONGO_URI');
  if (!process.env.JWT_SECRET) missingEnv.push('JWT_SECRET');

  if (missingEnv.length > 0) {
    throw new Error(`Missing required environment variables: ${missingEnv.join(', ')}`);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const PORT = process.env.PORT || 3030;
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

if (require.main === module && process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

module.exports = app;
