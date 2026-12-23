import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3917);
  const appUrl = await app.getUrl();
  console.log(`Listening on ${appUrl}/graphql...`);
}

await bootstrap();
