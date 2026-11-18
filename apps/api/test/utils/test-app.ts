import { type LoginResponse } from '@edtech/shared';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/http/configure-app';

export interface TestApp {
  app: INestApplication;
  dataSource: DataSource;
  http: () => ReturnType<typeof request>;
}

export async function createTestApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: ['error'] });
  configureApp(app, 'http://localhost:5173');
  await app.init();
  return {
    app,
    dataSource: app.get(DataSource),
    http: () => request(app.getHttpServer()),
  };
}

export const TEST_PASSWORD = 'Password123!';

export async function login(testApp: TestApp, email: string): Promise<LoginResponse> {
  const res = await testApp
    .http()
    .post('/auth/login')
    .send({ email, password: TEST_PASSWORD })
    .expect(200);
  return res.body as LoginResponse;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
