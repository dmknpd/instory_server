import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1768563787199 implements MigrationInterface {
    name = 'Migration1768563787199'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pages" ALTER COLUMN "description" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pages" ALTER COLUMN "description" SET NOT NULL`);
    }

}
