import { INestApplication } from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource, ObjectLiteral } from 'typeorm';

export class DatabaseHelper {
  private dataSource: DataSource;

  constructor(app: INestApplication) {
    this.dataSource = app.get<DataSource>(getDataSourceToken());
  }

  async clearDatabase(): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    const tables = await queryRunner.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        AND table_name NOT LIKE '%migration%'
    `);

    await queryRunner.query(`SET CONSTRAINTS ALL DEFERRED`);

    for (const { table_name } of tables) {
      await queryRunner.query(`TRUNCATE TABLE "${table_name}" CASCADE`);
    }

    await queryRunner.release();
  }

  getRepository<T extends ObjectLiteral>(entity: any) {
    return this.dataSource.getRepository<T>(entity);
  }

  async close(): Promise<void> {
    await this.dataSource.destroy();
  }
}
