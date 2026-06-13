import express from 'express';
import http from 'http';
import path from 'path';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { connectDB } from './server/config/db';
import { initializeSocket } from './server/socket/socketHandler';
import apiRouter from './server/routes/api';

// Load environmental configuration
dotenv.config();

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  // Set up body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Seed / Initialize database connection
  await connectDB();

  // Attach API routes BEFORE Vite middleware
  app.use('/api', apiRouter);

  // Initialize Socket.IO
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    pingInterval: 10000,
    pingTimeout: 5000,
  });

  initializeSocket(io);

  // Integrate Vite server in development mode, or serve static build files in production mode
  if (process.env.NODE_ENV !== 'production') {
    console.log('🚧 Setting up Vite Development Server Middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('⚡ Running in PRODUCTION - serving compiled static assets.');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Fallback route handling for SPA routes in dev
  app.get('*', (req, res, next) => {
    if (process.env.NODE_ENV !== 'production' && !req.path.startsWith('/api')) {
      // Allow Vite middleware to route SPA requests
      next();
    } else {
      res.status(404).json({ error: 'Endpoint not found' });
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SupportVision running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
  });
}

startServer().catch((error) => {
  console.error('💥 Fatal server startup error:', error);
}
);
