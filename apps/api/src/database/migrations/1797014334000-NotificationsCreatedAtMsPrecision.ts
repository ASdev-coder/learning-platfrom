import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationsCreatedAtMsPrecision1797014334000 implements MigrationInterface {
  name = 'NotificationsCreatedAtMsPrecision1797014334000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Rounds existing values to ms; the index on (user_id, created_at, id) is rebuilt automatically.
    await queryRunner.query(
      `ALTER TABLE "notifications" ALTER COLUMN "created_at" TYPE TIMESTAMP(3) WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notifications" ALTER COLUMN "created_at" TYPE TIMESTAMP WITH TIME ZONE`,
    );
  }
}