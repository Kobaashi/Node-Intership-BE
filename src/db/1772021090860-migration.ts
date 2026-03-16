import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1772021090860 implements MigrationInterface {
  name = 'Migration1772021090860';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."notification_type_enum" AS ENUM('instant', 'scheduled')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_category_enum" AS ENUM('user_join_request', 'user_invited', 'request_accepted', 'request_declined', 'request_canceled', 'request_accepted', 'request_declined', 'request_canceled', 'company_deleted', 'user_left_company', 'user_removed_from_company', 'quiz_created', 'quiz_reminder', 'send_invatation', 'send_request')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" character varying NOT NULL, "companyId" character varying, "initiatorId" character varying, "referenceId" character varying, "text" character varying NOT NULL, "isRead" boolean NOT NULL DEFAULT false, "type" "public"."notification_type_enum" NOT NULL DEFAULT 'instant', "category" "public"."notification_category_enum" NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_705b6c7cdf9b2c2ff7ac7872cb7" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "notification"`);
    await queryRunner.query(`DROP TYPE "public"."notification_category_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notification_type_enum"`);
  }
}
