import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1783419079026 implements MigrationInterface {
  name = 'Migration1783419079026';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add new column on medias (before dropping old column, so data can be migrated)
    await queryRunner.query(`ALTER TABLE "medias" ADD "pageId" integer`);
    // 2. Copy existing relationship data from pages.mediaId to medias.pageId
    await queryRunner.query(
      `UPDATE "medias" SET "pageId" = "pages"."id" FROM "pages" WHERE "pages"."mediaId" = "medias"."id"`,
    );
    // 3. Drop old FK constraint on pages.mediaId
    await queryRunner.query(
      `ALTER TABLE "pages" DROP CONSTRAINT "FK_c1447bdd49b8e432f57a58583eb"`,
    );
    // 4. Drop old UNIQUE constraint on pages.mediaId
    await queryRunner.query(
      `ALTER TABLE "pages" DROP CONSTRAINT "REL_c1447bdd49b8e432f57a58583e"`,
    );
    // 5. Drop old column
    await queryRunner.query(`ALTER TABLE "pages" DROP COLUMN "mediaId"`);
    // 6. Add constraints on new column
    await queryRunner.query(
      `ALTER TABLE "medias" ADD CONSTRAINT "UQ_62d98658e13b4f72bd1df0102d7" UNIQUE ("pageId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "medias" ADD CONSTRAINT "FK_62d98658e13b4f72bd1df0102d7" FOREIGN KEY ("pageId") REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Restore old column on pages
    await queryRunner.query(`ALTER TABLE "pages" ADD "mediaId" integer`);
    // 2. Copy relationship data from medias.pageId back to pages.mediaId
    await queryRunner.query(
      `UPDATE "pages" SET "mediaId" = "medias"."id" FROM "medias" WHERE "medias"."pageId" = "pages"."id"`,
    );
    // 3. Drop new FK constraint on medias.pageId
    await queryRunner.query(
      `ALTER TABLE "medias" DROP CONSTRAINT "FK_62d98658e13b4f72bd1df0102d7"`,
    );
    // 4. Drop new UNIQUE constraint on medias.pageId
    await queryRunner.query(
      `ALTER TABLE "medias" DROP CONSTRAINT "UQ_62d98658e13b4f72bd1df0102d7"`,
    );
    // 5. Drop new column
    await queryRunner.query(`ALTER TABLE "medias" DROP COLUMN "pageId"`);
    // 6. Add constraints on restored column
    await queryRunner.query(
      `ALTER TABLE "pages" ADD CONSTRAINT "REL_c1447bdd49b8e432f57a58583e" UNIQUE ("mediaId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "pages" ADD CONSTRAINT "FK_c1447bdd49b8e432f57a58583eb" FOREIGN KEY ("mediaId") REFERENCES "medias"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
