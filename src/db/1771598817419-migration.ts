import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1771598817419 implements MigrationInterface {
    name = 'Migration1771598817419'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_user" ALTER COLUMN "role" SET DEFAULT 'member'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_user" ALTER COLUMN "role" DROP DEFAULT`);
    }

}
