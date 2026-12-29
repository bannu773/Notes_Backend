// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { connectToDatabase } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import { requireLogin } from './middleware/requireLogin';
import notesRoutes from './routes/notes';
import categoryRoutes from './routes/categories';
import uploadRoutes from './routes/upload';
import webNotesRoutes from './routes/webNotes';
import drawingsRoutes from './routes/drawings';

// Initialize Express app
const app: Application = express();

// Connect to database
connectToDatabase();

// Middleware
app.use(cors());
app.use(helmet());
app.use(morgan('combined'));
// Before the body parsers, so strangers cannot make the server read large uploads
app.use('/api', requireLogin);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Zen Coder Notes Backend is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/notes', notesRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/webnotes', webNotesRoutes);
app.use('/api/drawings', drawingsRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handling middleware
app.use(errorHandler);

export default app;
