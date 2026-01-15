import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1768309594555 implements MigrationInterface {
    name = 'Migration1768309594555'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" ADD "jti" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" ADD CONSTRAINT "UQ_7559f06f96ec3667355e233c98b" UNIQUE ("jti")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" DROP CONSTRAINT "UQ_7559f06f96ec3667355e233c98b"`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" DROP COLUMN "jti"`);
    }

}
