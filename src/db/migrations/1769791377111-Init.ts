import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1769791377111 implements MigrationInterface {
    name = 'Init1769791377111'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user-sessions" DROP COLUMN "expriresAt"`);
        await queryRunner.query(`ALTER TABLE "user" ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "user" ADD "updatedAt" TIMESTAMP DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "user-sessions" ADD "updatedAt" TIMESTAMP DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "user-sessions" ADD "deletedAt" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "user-sessions" ADD "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user-sessions" DROP COLUMN "expiresAt"`);
        await queryRunner.query(`ALTER TABLE "user-sessions" DROP COLUMN "deletedAt"`);
        await queryRunner.query(`ALTER TABLE "user-sessions" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "createdAt"`);
        await queryRunner.query(`ALTER TABLE "user-sessions" ADD "expriresAt" TIMESTAMP WITH TIME ZONE NOT NULL`);
    }

}
