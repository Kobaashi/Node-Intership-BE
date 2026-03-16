import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1770909800611 implements MigrationInterface {
  name = 'Migration1770909800611';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."company_user_role_enum" RENAME TO "company_user_role_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."company_user_role_enum" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_user" ALTER COLUMN "role" TYPE "public"."company_user_role_enum" USING "role"::"text"::"public"."company_user_role_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."company_user_role_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."company_user_role_enum_old" AS ENUM('OWNER', 'ADMIN', 'MEMBER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_user" ALTER COLUMN "role" TYPE "public"."company_user_role_enum_old" USING "role"::"text"::"public"."company_user_role_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."company_user_role_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."company_user_role_enum_old" RENAME TO "company_user_role_enum"`,
    );
  }
}
