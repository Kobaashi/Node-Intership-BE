import { Module } from '@nestjs/common';
import { databaseProviders } from 'src/service/providers/data.providers';

@Module({
  providers: [...databaseProviders],
  exports: [...databaseProviders],
})
export class DatabaseModule {}
