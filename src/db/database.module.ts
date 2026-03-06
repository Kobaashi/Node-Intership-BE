import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DEPLOYMENTDB'),
        autoLoadEntities: true,
        synchronize: true,
        migrationsRun: true,
        logging: true,
        migrations: ['src/db/migrations/*.js'],
      }),
    }),
  ],
})
export class DatabaseModule {}
