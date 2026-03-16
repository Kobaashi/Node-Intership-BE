import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1771424598813 implements MigrationInterface {
  name = 'Migration1771424598813';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "quiz_complete" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "totalQuestions" integer NOT NULL, "correctAnswers" integer NOT NULL, "score" numeric(5,4) NOT NULL, "answers" jsonb NOT NULL, "completedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid, "quizId" uuid, "companyId" uuid, CONSTRAINT "PK_e3502349f660dc2e9adf538a456" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "quiz" ADD "createdById" uuid NOT NULL`);
    await queryRunner.query(`ALTER TABLE "quiz" ADD "updatedById" uuid`);
    await queryRunner.query(`ALTER TABLE "user" ADD "overAllRating" numeric(5,4)`);
    await queryRunner.query(
      `ALTER TABLE "user" ADD "totalQuestionsAnswered" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "totalCorrectAnswers" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz" ADD CONSTRAINT "FK_fc8816eda592f8df0f4c1786960" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz" ADD CONSTRAINT "FK_7b3923970af5872e50a7056e050" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_complete" ADD CONSTRAINT "FK_a86ca302925082a3b30c7e4ec5b" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_complete" ADD CONSTRAINT "FK_f5e8a2825f691bfe0e74ef8a59d" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_complete" ADD CONSTRAINT "FK_4a9065114bcd844536488cba0ea" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quiz_complete" DROP CONSTRAINT "FK_4a9065114bcd844536488cba0ea"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_complete" DROP CONSTRAINT "FK_f5e8a2825f691bfe0e74ef8a59d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quiz_complete" DROP CONSTRAINT "FK_a86ca302925082a3b30c7e4ec5b"`,
    );
    await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_7b3923970af5872e50a7056e050"`);
    await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_fc8816eda592f8df0f4c1786960"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "totalCorrectAnswers"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "totalQuestionsAnswered"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "overAllRating"`);
    await queryRunner.query(`ALTER TABLE "quiz" DROP COLUMN "updatedById"`);
    await queryRunner.query(`ALTER TABLE "quiz" DROP COLUMN "createdById"`);
    await queryRunner.query(`DROP TABLE "quiz_complete"`);
  }
}
