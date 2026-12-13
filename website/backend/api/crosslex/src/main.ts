import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module';
import { getCorsOptions } from './cors.config';
import { EcsLoggerService } from './logging';

async function bootstrap(): Promise<void> {
  // bufferLogs holds Nest's own bootstrap output until useLogger runs, so
  // even the startup lines come out as ECS JSON rather than Nest's
  // colourised console format.
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(new EcsLoggerService());
  app.use(cookieParser());
  app.enableCors(getCorsOptions());
  app.useGlobalPipes(
    new ValidationPipe({
      // Runs class-transformer (so @Transform decorators actually fire)
      // and turns plain input objects into real DTO class instances.
      transform: true,
      // Strips any property without a class-validator decorator...
      whitelist: true,
      // ...and rejects the request outright if one was sent, rather than
      // silently dropping it.
      forbidNonWhitelisted: true,
    }),
  );
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}

void bootstrap();
