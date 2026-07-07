import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1783425992110 implements MigrationInterface {
  name = 'Migration1783425992110';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."medias_type_enum" RENAME TO "medias_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."medias_type_enum" AS ENUM('image', 'video', 'gif')`,
    );
    await queryRunner.query(
      `ALTER TABLE "medias" ALTER COLUMN "type" TYPE "public"."medias_type_enum" USING "type"::"text"::"public"."medias_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."medias_type_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."medias_type_enum_old" AS ENUM('image', 'video')`,
    );
    await queryRunner.query(
      `ALTER TABLE "medias" ALTER COLUMN "type" TYPE "public"."medias_type_enum_old" USING "type"::"text"::"public"."medias_type_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."medias_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."medias_type_enum_old" RENAME TO "medias_type_enum"`,
    );
  }
}
