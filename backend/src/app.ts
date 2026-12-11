import 'reflect-metadata';
import { AssessmentController } from './assessment.controller';
import { Module, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { LessonsController, QuestionsController } from './controllers';
import { PostgresStore } from './postgres-store';
import { DatabaseService } from './database.service';
import { AdminWriteGuard } from './admin-write.guard';
import { AuthController, ProgressController } from './auth-progress.controller';
import { AuthProgressService } from './auth-progress.service';
import { UserAuthGuard } from './user-auth.guard';

  @Module({
    controllers: [
      LessonsController,
      QuestionsController,
      AssessmentController,
      AuthController,
      ProgressController,
    ],
    providers: [
      DatabaseService,
      PostgresStore,
      AdminWriteGuard,
      AuthProgressService,
      UserAuthGuard,
    ],
  })
class AppModule {}

export async function createApp() {
  const app = await NestFactory.create(AppModule, { logger: process.env.NODE_ENV === 'test' ? false : undefined });
  app.enableCors({ methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'] });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  const config = new DocumentBuilder()
    .setTitle('Interview English API')
      .setDescription('Backend NestJS cho Interview English. Nội dung Lessons và Questions yêu cầu token quản trị khi ghi; tài khoản người học và tiến độ dùng token riêng.')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        description: 'Nhập token quản trị để thêm, sửa hoặc xóa dữ liệu.',
      },
      'admin-token',
    )
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', description: 'Token do đăng ký hoặc đăng nhập trả về.' },
      'user-token',
    )
    .setVersion('1.0.0')
    .addTag('1. Lessons - Bài học', 'Danh sách, chi tiết, tạo, sửa, xóa và lấy câu hỏi theo bài.')
    .addTag('2. Questions - Câu hỏi', 'Danh sách, lọc theo bài, chi tiết, tạo, sửa và xóa.')
    .addTag('3. Auth - Tài khoản', 'Đăng ký và đăng nhập tài khoản học viên.')
    .addTag('4. Progress - Đồng bộ tiến độ', 'Đọc và ghi tiến độ của tài khoản hiện tại.')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  // Swagger yêu cầu token cho các thao tác ghi dữ liệu.
  for (const [route, path] of Object.entries(document.paths)) {
    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      const operation = path[method];

      if (
        operation &&
        (route.startsWith('/api/lessons') || route.startsWith('/api/questions'))
      ) {
        operation.security = [{ 'admin-token': [] }];
        operation.responses['401'] = {
          description: 'Thiếu token quản trị hoặc token không hợp lệ.',
        };
        operation.responses['503'] = {
          description: 'Server chưa cấu hình token quản trị.',
        };
      }
    }
  }
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'openapi.json',
    swaggerOptions: { persistAuthorization: false, docExpansion: 'list', displayRequestDuration: true },
    customSiteTitle: 'Interview English | Swagger Docs',
  });
  const express = app.getHttpAdapter().getInstance();
  express.get('/', (_req: unknown, res: { redirect: (url: string) => void }) => res.redirect('/docs'));
  express.get('/health', (_req: unknown, res: { json: (body: unknown) => void }) => res.json({ status: 'ok', service: 'interview-english-api' }));
  app.enableShutdownHooks();
  return app;
}
