import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import apiRouter from './routes/index.js';
import { errorHandler } from './middlewares/error.js';

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(process.cwd(), 'src/uploads')));

// Routes
app.use('/api', apiRouter);

// Root route welcome message
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to GOKA Homestay RESTful API'
  });
});

// Handling 404 Route Not Found
app.use((req, res, next) => {
  const error = new Error(`Đường dẫn ${req.originalUrl} không tồn tại trên hệ thống.`);
  error.statusCode = 404;
  next(error);
});

// Global Error Handler
app.use(errorHandler);

export default app;
