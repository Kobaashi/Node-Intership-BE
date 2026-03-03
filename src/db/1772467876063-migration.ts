import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1772467876063 implements MigrationInterface {
    name = 'Migration1772467876063'

    public async up(queryRunner: QueryRunner): Promise<void> {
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
    }

}
