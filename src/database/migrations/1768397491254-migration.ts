import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1768397491254 implements MigrationInterface {
    name = 'Migration1768397491254'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_email_tokens" RENAME COLUMN "expires_at" TO "expiresAt"`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" DROP COLUMN "expires_at"`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" ADD "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" ADD "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" DROP COLUMN "createdAt"`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" DROP COLUMN "expiresAt"`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "user_refresh_tokens" ADD "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL`);
        await queryRunner.query(`ALTER TABLE "user_email_tokens" RENAME COLUMN "expiresAt" TO "expires_at"`);
    }

}
