import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1772449843109 implements MigrationInterface {
  name = 'Migration1772449843109';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."notification_type_enum" AS ENUM('instant', 'scheduled')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_category_enum" AS ENUM('user_join_request', 'user_invited', 'request_accepted', 'request_declined', 'request_canceled', 'invitation_accepted', 'invitation_declined', 'invitation_canceled', 'company_deleted', 'user_left_company', 'user_removed_from_company', 'quiz_created', 'quiz_reminder', 'quiz_updated\`,', 'quiz_deleted', 'quiz_available', 'send_invatation', 'send_request')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" character varying NOT NULL, "companyId" character varying, "initiatorId" character varying, "referenceId" character varying, "text" character varying NOT NULL, "isRead" boolean NOT NULL DEFAULT false, "type" "public"."notification_type_enum" NOT NULL DEFAULT 'instant', "category" "public"."notification_category_enum" NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_705b6c7cdf9b2c2ff7ac7872cb7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."user_request_status_enum" RENAME TO "user_request_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_request_status_enum" AS ENUM('pending', 'accepted', 'declined', 'rejected', 'canceled', 'fired', 'left')`,
    );
    await queryRunner.query(`ALTER TABLE "user_request" ALTER COLUMN "status" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "user_request" ALTER COLUMN "status" TYPE "public"."user_request_status_enum" USING "status"::"text"::"public"."user_request_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_request" ALTER COLUMN "status" SET DEFAULT 'pending'`,
    );
    await queryRunner.query(`DROP TYPE "public"."user_request_status_enum_old"`);
    await queryRunner.query(
      `ALTER TYPE "public"."company_invitation_status_enum" RENAME TO "company_invitation_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."company_invitation_status_enum" AS ENUM('pending', 'accepted', 'declined', 'rejected', 'canceled', 'fired', 'left')`,
    );
    await queryRunner.query(`ALTER TABLE "company_invitation" ALTER COLUMN "status" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "company_invitation" ALTER COLUMN "status" TYPE "public"."company_invitation_status_enum" USING "status"::"text"::"public"."company_invitation_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitation" ALTER COLUMN "status" SET DEFAULT 'pending'`,
    );
    await queryRunner.query(`DROP TYPE "public"."company_invitation_status_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."company_invitation_status_enum_old" AS ENUM('pending', 'accepted', 'declined', 'rejected', 'canceled')`,
    );
    await queryRunner.query(`ALTER TABLE "company_invitation" ALTER COLUMN "status" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "company_invitation" ALTER COLUMN "status" TYPE "public"."company_invitation_status_enum_old" USING "status"::"text"::"public"."company_invitation_status_enum_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitation" ALTER COLUMN "status" SET DEFAULT 'pending'`,
    );
    await queryRunner.query(`DROP TYPE "public"."company_invitation_status_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."company_invitation_status_enum_old" RENAME TO "company_invitation_status_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_request_status_enum_old" AS ENUM('pending', 'accepted', 'declined', 'rejected', 'canceled')`,
    );
    await queryRunner.query(`ALTER TABLE "user_request" ALTER COLUMN "status" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "user_request" ALTER COLUMN "status" TYPE "public"."user_request_status_enum_old" USING "status"::"text"::"public"."user_request_status_enum_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_request" ALTER COLUMN "status" SET DEFAULT 'pending'`,
    );
    await queryRunner.query(`DROP TYPE "public"."user_request_status_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."user_request_status_enum_old" RENAME TO "user_request_status_enum"`,
    );
    await queryRunner.query(`DROP TABLE "notification"`);
    await queryRunner.query(`DROP TYPE "public"."notification_category_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notification_type_enum"`);
  }
}
