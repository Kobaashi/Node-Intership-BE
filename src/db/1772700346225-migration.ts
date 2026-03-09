import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1772700346225 implements MigrationInterface {
    name = 'Migration1772700346225'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quiz_complete" ALTER COLUMN "answers" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quiz_complete" ALTER COLUMN "answers" SET NOT NULL`);
    }

}
