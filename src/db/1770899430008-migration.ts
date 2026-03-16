import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1770899430008 implements MigrationInterface {
  name = 'Migration1770899430008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "company" DROP CONSTRAINT "FK_ee87438803acb531639e8284be0"`,
    );
    await queryRunner.query(`ALTER TABLE "company" RENAME COLUMN "ownerId" TO "owner"`);
    await queryRunner.query(
      `ALTER TABLE "company" ADD CONSTRAINT "FK_e319adecedfc2110ce3ff01b091" FOREIGN KEY ("owner") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "company" DROP CONSTRAINT "FK_e319adecedfc2110ce3ff01b091"`,
    );
    await queryRunner.query(`ALTER TABLE "company" RENAME COLUMN "owner" TO "ownerId"`);
    await queryRunner.query(
      `ALTER TABLE "company" ADD CONSTRAINT "FK_ee87438803acb531639e8284be0" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
