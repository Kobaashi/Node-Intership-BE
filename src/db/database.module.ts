import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as fs from 'fs';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbConfig = {
          type: (config.get<'postgres' | 'mysql'>('DB_TYPE') || 'postgres') as 'postgres',
          host: config.get<string>('POSTGRES_HOST') || 'localhost',
          port: Number(config.get<number>('POSTGRES_PORT')) || 5432,
          username: config.get<string>('POSTGRES_USER') || 'test',
          password: config.get<string>('POSTGRES_PASSWORD') || 'testpass',
          database: config.get<string>('POSTGRES_DB') || 'test_db',

          autoLoadEntities: true,
          synchronize: config.get<string>('DB_SYNCHRONIZE') === 'true',
          dropSchema: config.get<string>('DB_DROP_SCHEMA') === 'true',
          logging: config.get<string>('NODE_ENV') !== 'test',

          // ssl: {
          //   rejectUnauthorized: false,
          //   ca: fs.readFileSync('/home/ec2-user/global-bundle.pem'),
          // },
        };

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
