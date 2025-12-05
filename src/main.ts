import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  try {
    logger.log('Starting application...');
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    
    // Enable CORS for LAN access
    app.enableCors({
      origin: true, // Allow all origins
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    });

    // Serve static files (for frontend)
    app.useStaticAssets('public');
    app.useStaticAssets('../frontend-offline', { prefix: '/app/' });

    // Enable validation pipes for request body parsing
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    
    const port = process.env.PORT ?? 3001; // Changed to 3001 for Next.js compatibility
    await app.listen(port, '0.0.0.0'); // Listen on all network interfaces
    
    logger.log(`🚀 NestJS API running on port ${port}`);
    logger.log(`📡 Local: http://localhost:${port}`);
    logger.log(`🌐 Network: http://[your-local-ip]:${port}`);
    logger.log(`🎯 Next.js will run on port 3000`);
  } catch (error) {
    logger.error('Failed to start application', error);
    process.exit(1);
  }
}

console.log("run");



bootstrap();
