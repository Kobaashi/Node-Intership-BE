import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1771319576776 implements MigrationInterface {
  name = 'Migration1771319576776';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "company_user" DROP COLUMN "role"`);
    await queryRunner.query(`DROP TYPE "public"."company_user_role_enum"`);
    await queryRunner.query(`ALTER TABLE "company_user" ADD "role" text NOT NULL DEFAULT 'member'`);
    await queryRunner.query(`ALTER TABLE "user_request" DROP COLUMN "status"`);
    await queryRunner.query(`DROP TYPE "public"."user_request_status_enum"`);
    await queryRunner.query(
      `ALTER TABLE "user_request" ADD "status" text NOT NULL DEFAULT 'pending'`,
    );
    await queryRunner.query(`ALTER TABLE "company_invitation" DROP COLUMN "status"`);
    await queryRunner.query(`DROP TYPE "public"."company_invitation_status_enum"`);
    await queryRunner.query(
      `ALTER TABLE "company_invitation" ADD "status" text NOT NULL DEFAULT 'pending'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "company_invitation" DROP COLUMN "status"`);
    await queryRunner.query(
      `CREATE TYPE "public"."company_invitation_status_enum" AS ENUM('pending', 'accepted', 'declined', 'rejected', 'canceled')`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitation" ADD "status" "public"."company_invitation_status_enum" NOT NULL DEFAULT 'pending'`,
    );
    await queryRunner.query(`ALTER TABLE "user_request" DROP COLUMN "status"`);
    await queryRunner.query(
      `CREATE TYPE "public"."user_request_status_enum" AS ENUM('pending', 'accepted', 'declined', 'rejected', 'canceled')`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_request" ADD "status" "public"."user_request_status_enum" NOT NULL DEFAULT 'pending'`,
    );
    await queryRunner.query(`ALTER TABLE "company_user" DROP COLUMN "role"`);
    await queryRunner.query(
      `CREATE TYPE "public"."company_user_role_enum" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_user" ADD "role" "public"."company_user_role_enum" NOT NULL`,
    );
  }
}
