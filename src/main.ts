import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  // app.set('trust proxy', 1); // enable if behind a load balancer
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
