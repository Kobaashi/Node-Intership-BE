import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1772465631352 implements MigrationInterface {
    name = 'Migration1772465631352'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "overAllRating"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "totalQuestionsAnswered"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "totalCorrectAnswers"`);
        await queryRunner.query(`ALTER TABLE "company_user" ADD "overAllRating" numeric(5,4)`);
        await queryRunner.query(`ALTER TABLE "company_user" ADD "totalQuestionsAnswered" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "company_user" ADD "totalCorrectAnswers" integer NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_user" DROP COLUMN "totalCorrectAnswers"`);
        await queryRunner.query(`ALTER TABLE "company_user" DROP COLUMN "totalQuestionsAnswered"`);
        await queryRunner.query(`ALTER TABLE "company_user" DROP COLUMN "overAllRating"`);
        await queryRunner.query(`ALTER TABLE "user" ADD "totalCorrectAnswers" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "user" ADD "totalQuestionsAnswered" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "user" ADD "overAllRating" numeric(5,4)`);
    }

}
