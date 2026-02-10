import { ConfigModule, ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { MyTypeOrmLogger } from 'src/shared/service/logger/logger.service';
import { DataSource, DataSourceOptions } from 'typeorm';

config();

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT),
  username: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  synchronize: false,
  logging: true,
  logger: new MyTypeOrmLogger(),
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/**/*{.ts,.js}'],
  migrationsRun: false,
  migrationsTableName: 'migrations',
};

export default new DataSource(dataSourceOptions);
