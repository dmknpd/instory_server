import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1783340125267 implements MigrationInterface {
    name = 'Migration1783340125267'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "medias" ADD "dirName" character varying(255)`);
        await queryRunner.query(`UPDATE "medias" SET "dirName" = SUBSTRING("path" FROM '^(.+)/[^/]*$') WHERE "dirName" IS NULL`);
        await queryRunner.query(`ALTER TABLE "medias" ALTER COLUMN "dirName" SET NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "medias" DROP COLUMN "dirName"`);
    }

}
