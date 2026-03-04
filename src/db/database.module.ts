// src/db/database.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // ✅ Явні типи для кожного поля — вирішує проблему TypeScript
        const dbConfig = {
          type: (config.get<'postgres' | 'mysql'>('DB_TYPE') || 'postgres') as 'postgres',
          host: config.get<string>('DB_HOST') || 'localhost',
          port: config.get<number>('DB_PORT') || 5433,
          username: config.get<string>('DB_USERNAME') || 'test',
          password: config.get<string>('DB_PASSWORD') || 'testpass',
          database: config.get<string>('DB_DATABASE') || 'test_db',
          autoLoadEntities: true,
          synchronize: config.get<string>('DB_SYNCHRONIZE') === 'true',
          dropSchema: config.get<string>('DB_DROP_SCHEMA') === 'true',
          logging: config.get<string>('NODE_ENV') !== 'test',
        };

        // ✅ Логування для дебагу (видаліть після налагодження)
        console.log('🔍 [DatabaseModule] Config values:', {
          ...dbConfig,
          password: dbConfig.password ? '***' : '❌ UNDEFINED',
        });

        return dbConfig;
      },
    }),
  ],
})
export class DatabaseModule {}
