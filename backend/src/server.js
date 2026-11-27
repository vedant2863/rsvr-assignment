import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

// Connect to MongoDB
connectDB();

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`MERN Express Auth Backend running on port ${PORT}`);
  console.log(`API Base: http://localhost:${PORT}/api/auth`);
  console.log(`=======================================================`);
});

export default app;
