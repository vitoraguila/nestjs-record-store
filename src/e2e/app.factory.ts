import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { GlobalExceptionFilter } from '../shared/filters/global-exception.filter';

export async function createTestApp(module?: TestingModule): Promise<INestApplication> {
  const moduleFixture: TestingModule =
    module ||
    (await Test.createTestingModule({
      imports: [AppModule],
    }).compile());

  const app = moduleFixture.createNestApplication();

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      disableErrorMessages: false,
    }),
  );

  await app.init();
  return app;
}
