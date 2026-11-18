import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAnnouncements1794430629514 implements MigrationInterface {
    name = 'CreateAnnouncements1794430629514'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "announcements" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid NOT NULL,
                "title" character varying(200) NOT NULL,
                "body" text NOT NULL,
                "publish_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                CONSTRAINT "PK_b3ad760876ff2e19d58e05dc8b0" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_announcements_course_id_publish_at" ON "announcements" ("course_id", "publish_at")
        `);
        await queryRunner.query(`
            ALTER TABLE "announcements"
            ADD CONSTRAINT "FK_e8f5ed3ae7b8b9e1f18fe9bb150" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "announcements" DROP CONSTRAINT "FK_e8f5ed3ae7b8b9e1f18fe9bb150"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_announcements_course_id_publish_at"
        `);
        await queryRunner.query(`
            DROP TABLE "announcements"
        `);
    }

}
