import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './db/database.module';
import { DatabaseService } from './db/database.service';
import { UserModule } from './app/user/user.module';
import { PaginationService } from './shared/service/pagination/pagination.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    UserModule,
  ],
  controllers: [AppController],
  providers: [AppService, DatabaseService, PaginationService],
})
export class AppModule {}
