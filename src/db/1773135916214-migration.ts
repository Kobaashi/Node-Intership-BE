import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1773135916214 implements MigrationInterface {
    name = 'Migration1773135916214'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."notification_type_enum" AS ENUM('instant', 'scheduled')`);
        await queryRunner.query(`CREATE TYPE "public"."notification_category_enum" AS ENUM('user_join_request', 'user_invited', 'request_accepted', 'request_declined', 'request_canceled', 'invitation_accepted', 'invitation_declined', 'invitation_canceled', 'company_deleted', 'user_left_company', 'user_removed_from_company', 'quiz_created', 'quiz_reminder', 'quiz_updated\`,', 'quiz_deleted', 'quiz_available', 'send_invatation', 'send_request')`);
        await queryRunner.query(`CREATE TABLE "notification" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "userId" character varying NOT NULL, "companyId" character varying, "initiatorId" character varying, "referenceId" character varying, "text" character varying NOT NULL, "isRead" boolean NOT NULL DEFAULT false, "type" "public"."notification_type_enum" NOT NULL DEFAULT 'instant', "category" "public"."notification_category_enum" NOT NULL, CONSTRAINT "PK_705b6c7cdf9b2c2ff7ac7872cb7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD "auth0Id" character varying`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD "updatedAt" TIMESTAMP DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD "deletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP COLUMN "deletedAt"`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP COLUMN "createdAt"`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP COLUMN "auth0Id"`);
        await queryRunner.query(`DROP TABLE "notification"`);
        await queryRunner.query(`DROP TYPE "public"."notification_category_enum"`);
        await queryRunner.query(`DROP TYPE "public"."notification_type_enum"`);
    }

}
