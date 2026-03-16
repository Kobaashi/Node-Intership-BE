import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1770715586038 implements MigrationInterface {
  name = 'Migration1770715586038';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user-sessions" DROP CONSTRAINT "FK_44fdbbeb3cf993c8f852dec4745"`,
    );
    await queryRunner.query(`ALTER TABLE "user-sessions" ALTER COLUMN "userId" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "user-sessions" ADD CONSTRAINT "FK_44fdbbeb3cf993c8f852dec4745" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user-sessions" DROP CONSTRAINT "FK_44fdbbeb3cf993c8f852dec4745"`,
    );
    await queryRunner.query(`ALTER TABLE "user-sessions" ALTER COLUMN "userId" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "user-sessions" ADD CONSTRAINT "FK_44fdbbeb3cf993c8f852dec4745" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
