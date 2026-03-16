import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1771327086477 implements MigrationInterface {
  name = 'Migration1771327086477';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "quiz" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "title" character varying NOT NULL, "description" text NOT NULL, "frequencyInDays" integer NOT NULL, "companyId" uuid, CONSTRAINT "PK_422d974e7217414e029b3e641d0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "quiz_question" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "question" character varying NOT NULL, "correctOptionId" character varying, "quizId" uuid, CONSTRAINT "PK_0bab74c2a71b9b3f8a941104083" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "quiz_answer_option" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auth0Id" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "text" character varying NOT NULL, "questionId" uuid, CONSTRAINT "PK_822a5fd0aea75d5ae59c6a2383e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz" ADD CONSTRAINT "FK_26e0bc32ccf1dcebf73d0ceb77a" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_question" ADD CONSTRAINT "FK_13b266ec53985f521fb503a072e" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_answer_option" ADD CONSTRAINT "FK_eb0d53e906c47eb0956041fee4e" FOREIGN KEY ("questionId") REFERENCES "quiz_question"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quiz_answer_option" DROP CONSTRAINT "FK_eb0d53e906c47eb0956041fee4e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_question" DROP CONSTRAINT "FK_13b266ec53985f521fb503a072e"`,
    );
    await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_26e0bc32ccf1dcebf73d0ceb77a"`);
    await queryRunner.query(`DROP TABLE "quiz_answer_option"`);
    await queryRunner.query(`DROP TABLE "quiz_question"`);
    await queryRunner.query(`DROP TABLE "quiz"`);
  }
}
