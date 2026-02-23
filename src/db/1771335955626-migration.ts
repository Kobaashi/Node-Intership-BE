import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1771335955626 implements MigrationInterface {
    name = 'Migration1771335955626'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quiz" ADD "createdById" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "quiz" ADD "updatedById" uuid`);
        await queryRunner.query(`ALTER TABLE "quiz" ADD CONSTRAINT "FK_fc8816eda592f8df0f4c1786960" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quiz" ADD CONSTRAINT "FK_7b3923970af5872e50a7056e050" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_7b3923970af5872e50a7056e050"`);
        await queryRunner.query(`ALTER TABLE "quiz" DROP CONSTRAINT "FK_fc8816eda592f8df0f4c1786960"`);
        await queryRunner.query(`ALTER TABLE "quiz" DROP COLUMN "updatedById"`);
        await queryRunner.query(`ALTER TABLE "quiz" DROP COLUMN "createdById"`);
    }

}
