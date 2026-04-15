import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import 'reflect-metadata';
import { ResponseInterceptor } from './shared/interceptor/response.interceptor';
import { AllExepctionFilter } from './shared/filters/all_exepction.filter';
import cookieParser from 'cookie-parser';
import { BadRequestException, ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Cats example')
    .setDescription('The cats API description')
    .setVersion('1.0')
    .addTag('cats')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new AllExepctionFilter());
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) => {
        const messages = errors.map((err) => {
          const constraints = err.constraints ? Object.values(err.constraints).join(', ') : '';
          return `${err.property}: ${constraints}`;
        });
        return new BadRequestException(messages);
      },
    }),
  );
  app.useGlobalFilters(new AllExepctionFilter());
  app.enableCors({
    origin: [process.env.FRONTEND!, 'http://192.168.0.102:3000'],
    methods: ['GET', 'PUT', 'PATCH', 'POST', 'DELETE'],
    credentials: true,
  });
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
