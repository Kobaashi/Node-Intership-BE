import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1773739611522 implements MigrationInterface {
    name = 'Migration1773739611522'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "quiz" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "title" character varying NOT NULL, "description" text NOT NULL, "frequencyInDays" integer NOT NULL, "companyId" uuid, "createdById" uuid, "updatedById" uuid, CONSTRAINT "PK_422d974e7217414e029b3e641d0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "quiz_question" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "question" character varying NOT NULL, "correctOptionId" character varying, "quizId" uuid, CONSTRAINT "PK_0bab74c2a71b9b3f8a941104083" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "quiz_answer_option" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "text" character varying NOT NULL, "questionId" uuid, CONSTRAINT "PK_822a5fd0aea75d5ae59c6a2383e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."company_visible_enum" AS ENUM('hidden', 'visible')`);
        await queryRunner.query(`CREATE TABLE "company" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "name" character varying NOT NULL, "description" character varying NOT NULL, "visible" "public"."company_visible_enum" NOT NULL DEFAULT 'visible', "ownerId" uuid, CONSTRAINT "UQ_a76c5cd486f7779bd9c319afd27" UNIQUE ("name"), CONSTRAINT "PK_056f7854a7afdba7cbd6d45fc20" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."company_user_role_enum" AS ENUM('owner', 'admin', 'member')`);
        await queryRunner.query(`CREATE TABLE "company_user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "role" "public"."company_user_role_enum" NOT NULL DEFAULT 'member', "overAllRating" numeric(5,4), "totalQuestionsAnswered" integer NOT NULL DEFAULT '0', "totalCorrectAnswers" integer NOT NULL DEFAULT '0', "userId" uuid, "companyId" uuid, CONSTRAINT "PK_879141ebc259b4c0544b3f1ea4c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "firstName" character varying NOT NULL, "secondName" character varying NOT NULL, "email" character varying NOT NULL, "passwordHash" character varying, CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "user-sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "userId" uuid NOT NULL, "refreshTokenHash" character varying NOT NULL, "revoked" boolean NOT NULL DEFAULT false, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_878d1a158f62c28ad85a8d8b20f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."notification_type_enum" AS ENUM('instant', 'scheduled')`);
        await queryRunner.query(`CREATE TYPE "public"."notification_category_enum" AS ENUM('user_join_request', 'user_invited', 'request_accepted', 'request_declined', 'request_canceled', 'invitation_accepted', 'invitation_declined', 'invitation_canceled', 'company_deleted', 'user_left_company', 'user_removed_from_company', 'quiz_created', 'quiz_reminder', 'quiz_updated\`,', 'quiz_deleted', 'quiz_available', 'send_invatation', 'send_request')`);
        await queryRunner.query(`CREATE TABLE "notification" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "userId" character varying NOT NULL, "companyId" character varying, "initiatorId" character varying, "referenceId" character varying, "text" character varying NOT NULL, "isRead" boolean NOT NULL DEFAULT false, "type" "public"."notification_type_enum" NOT NULL DEFAULT 'instant', "category" "public"."notification_category_enum" NOT NULL, CONSTRAINT "PK_705b6c7cdf9b2c2ff7ac7872cb7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "user_request" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "message" text NOT NULL, "status" text NOT NULL DEFAULT 'pending', "userId" uuid, "companyId" uuid, CONSTRAINT "PK_5a8702f28aa636f59038532bb85" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "company_invitation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "message" text NOT NULL, "status" text NOT NULL DEFAULT 'pending', "companyId" uuid, "userId" uuid, CONSTRAINT "PK_ee97180f150b3bd7a9eab87221d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "quiz_complete" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "totalQuestions" integer NOT NULL, "correctAnswers" integer NOT NULL, "score" numeric(5,4) NOT NULL, "answers" jsonb NOT NULL, "completedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid, "quizId" uuid, "companyId" uuid, CONSTRAINT "PK_e3502349f660dc2e9adf538a456" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "quiz" ADD CONSTRAINT "FK_26e0bc32ccf1dcebf73d0ceb77a" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz" ADD CONSTRAINT "FK_fc8816eda592f8df0f4c1786960" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz" ADD CONSTRAINT "FK_7b3923970af5872e50a7056e050" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz_question" ADD CONSTRAINT "FK_13b266ec53985f521fb503a072e" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz_answer_option" ADD CONSTRAINT "FK_eb0d53e906c47eb0956041fee4e" FOREIGN KEY ("questionId") REFERENCES "quiz_question"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company" ADD CONSTRAINT "FK_ee87438803acb531639e8284be0" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_user" ADD CONSTRAINT "FK_b886c13768760ebda801512000b" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_user" ADD CONSTRAINT "FK_92e4bc953bf0ca4c707f29b0ff8" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user-sessions" ADD CONSTRAINT "FK_44fdbbeb3cf993c8f852dec4745" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_request" ADD CONSTRAINT "FK_d8054ca3475d5de52095c5286b8" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_request" ADD CONSTRAINT "FK_a6f9c33f89da5eee52354f780c3" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_invitation" ADD CONSTRAINT "FK_74ff2d6744b387bd665e0fb8d6a" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_invitation" ADD CONSTRAINT "FK_3bf6e2852c22310e1cb55fe9a5e" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD CONSTRAINT "FK_a86ca302925082a3b30c7e4ec5b" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD CONSTRAINT "FK_f5e8a2825f691bfe0e74ef8a59d" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" ADD CONSTRAINT "FK_4a9065114bcd844536488cba0ea" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP CONSTRAINT "FK_4a9065114bcd844536488cba0ea"`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP CONSTRAINT "FK_f5e8a2825f691bfe0e74ef8a59d"`);
        await queryRunner.query(`ALTER TABLE "quiz_complete" DROP CONSTRAINT "FK_a86ca302925082a3b30c7e4ec5b"`);
        await queryRunner.query(`ALTER TABLE "company_invitation" DROP CONSTRAINT "FK_3bf6e2852c22310e1cb55fe9a5e"`);
        await queryRunner.query(`ALTER TABLE "company_invitation" DROP CONSTRAINT "FK_74ff2d6744b387bd665e0fb8d6a"`);
        await queryRunner.query(`ALTER TABLE "user_request" DROP CONSTRAINT "FK_a6f9c33f89da5eee52354f780c3"`);
        await queryRunner.query(`ALTER TABLE "user_request" DROP CONSTRAINT "FK_d8054ca3475d5de52095c5286b8"`);
        await queryRunner.query(`ALTER TABLE "user-sessions" DROP CONSTRAINT "FK_44fdbbeb3cf993c8f852dec4745"`);
        await queryRunner.query(`ALTER TABLE "company_user" DROP CONSTRAINT "FK_92e4bc953bf0ca4c707f29b0ff8"`);
        await queryRunner.query(`ALTER TABLE "company_user" DROP CONSTRAINT "FK_b886c13768760ebda801512000b"`);
        await queryRunner.query(`ALTER TABLE "company" DROP CONSTRAINT "FK_ee87438803acb531639e8284be0"`);
        await queryRunner.query(`ALTER TABLE "quiz_answer_option" DROP CONSTRAINT "FK_eb0d53e906c47eb0956041fee4e"`);
        await queryRunner.query(`ALTER TABLE "quiz_question" DROP CONSTRAINT "FK_13b266ec53985f521fb503a072e"`);
        await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_7b3923970af5872e50a7056e050"`);
        await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_fc8816eda592f8df0f4c1786960"`);
        await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_26e0bc32ccf1dcebf73d0ceb77a"`);
        await queryRunner.query(`DROP TABLE "quiz_complete"`);
        await queryRunner.query(`DROP TABLE "company_invitation"`);
        await queryRunner.query(`DROP TABLE "user_request"`);
        await queryRunner.query(`DROP TABLE "notification"`);
        await queryRunner.query(`DROP TYPE "public"."notification_category_enum"`);
        await queryRunner.query(`DROP TYPE "public"."notification_type_enum"`);
        await queryRunner.query(`DROP TABLE "user-sessions"`);
        await queryRunner.query(`DROP TABLE "user"`);
        await queryRunner.query(`DROP TABLE "company_user"`);
        await queryRunner.query(`DROP TYPE "public"."company_user_role_enum"`);
        await queryRunner.query(`DROP TABLE "company"`);
        await queryRunner.query(`DROP TYPE "public"."company_visible_enum"`);
        await queryRunner.query(`DROP TABLE "quiz_answer_option"`);
        await queryRunner.query(`DROP TABLE "quiz_question"`);
        await queryRunner.query(`DROP TABLE "quiz"`);
    }

}
