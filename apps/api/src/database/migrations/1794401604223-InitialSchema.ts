import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1794401604223 implements MigrationInterface {
    name = 'InitialSchema1794401604223'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."user_role" AS ENUM('student', 'instructor', 'admin')
        `);
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "email" character varying(255) NOT NULL,
                "password_hash" character varying(255) NOT NULL,
                "full_name" character varying(200) NOT NULL,
                "role" "public"."user_role" NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_users_email" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "refresh_tokens" (
                "id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "token_hash" character(64) NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "revoked_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_refresh_tokens_user_id" ON "refresh_tokens" ("user_id")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."lesson_type" AS ENUM('video', 'text', 'quiz')
        `);
        await queryRunner.query(`
            CREATE TABLE "lessons" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "module_id" uuid NOT NULL,
                "title" character varying(200) NOT NULL,
                "type" "public"."lesson_type" NOT NULL,
                "content" text NOT NULL,
                "position" integer NOT NULL,
                "duration_min" integer NOT NULL,
                CONSTRAINT "uq_lessons_module_id_position" UNIQUE ("module_id", "position"),
                CONSTRAINT "PK_9b9a8d455cac672d262d7275730" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "modules" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid NOT NULL,
                "title" character varying(200) NOT NULL,
                "position" integer NOT NULL,
                CONSTRAINT "uq_modules_course_id_position" UNIQUE ("course_id", "position"),
                CONSTRAINT "PK_7dbefd488bd96c5bf31f0ce0c95" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."course_status" AS ENUM('draft', 'published', 'archived')
        `);
        await queryRunner.query(`
            CREATE TABLE "courses" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying(200) NOT NULL,
                "description" text NOT NULL,
                "status" "public"."course_status" NOT NULL DEFAULT 'draft',
                "instructor_id" uuid NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_3f70a487cc718ad8eda4e6d58c9" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_courses_status" ON "courses" ("status")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_courses_instructor_id" ON "courses" ("instructor_id")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."enrollment_status" AS ENUM('active', 'completed', 'cancelled')
        `);
        await queryRunner.query(`
            CREATE TABLE "enrollments" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "course_id" uuid NOT NULL,
                "status" "public"."enrollment_status" NOT NULL DEFAULT 'active',
                "enrolled_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "completed_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "uq_enrollments_user_id_course_id" UNIQUE ("user_id", "course_id"),
                CONSTRAINT "PK_7c0f752f9fb68bf6ed7367ab00f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_enrollments_course_id" ON "enrollments" ("course_id")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."progress_state" AS ENUM('not_started', 'in_progress', 'completed')
        `);
        await queryRunner.query(`
            CREATE TABLE "lesson_progress" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "enrollment_id" uuid NOT NULL,
                "lesson_id" uuid NOT NULL,
                "state" "public"."progress_state" NOT NULL DEFAULT 'not_started',
                "completed_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "uq_lesson_progress_enrollment_id_lesson_id" UNIQUE ("enrollment_id", "lesson_id"),
                CONSTRAINT "PK_e6223ebbc5f8f5fce40e0193de1" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."live_session_status" AS ENUM('scheduled', 'live', 'completed', 'cancelled')
        `);
        await queryRunner.query(`
            CREATE TABLE "live_sessions" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid NOT NULL,
                "title" character varying(200) NOT NULL,
                "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "ends_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "status" "public"."live_session_status" NOT NULL DEFAULT 'scheduled',
                "provider_room_id" character varying(200) NOT NULL,
                CONSTRAINT "PK_cc3225418b55b1e022dbfb6dca5" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_live_sessions_course_id_starts_at" ON "live_sessions" ("course_id", "starts_at")
        `);
        await queryRunner.query(`
            CREATE TABLE "attendances" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "session_id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_attendances_session_id_user_id" UNIQUE ("session_id", "user_id"),
                CONSTRAINT "PK_483ed97cd4cd43ab4a117516b69" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "refresh_tokens"
            ADD CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "lessons"
            ADD CONSTRAINT "FK_35fb2307535d90a6ed290af1f4a" FOREIGN KEY ("module_id") REFERENCES "modules"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "modules"
            ADD CONSTRAINT "FK_0a00005552998b16b7e89340843" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "courses"
            ADD CONSTRAINT "FK_4fdc83dd6b261101401ec259342" FOREIGN KEY ("instructor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "enrollments"
            ADD CONSTRAINT "FK_ff997f5a39cd24a491b9aca45c9" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "enrollments"
            ADD CONSTRAINT "FK_b79d0bf01779fdf9cfb6b092af3" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "lesson_progress"
            ADD CONSTRAINT "FK_2374c15822383f7e5362e27d417" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "lesson_progress"
            ADD CONSTRAINT "FK_980e74721039ebe210fee2eeca2" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "live_sessions"
            ADD CONSTRAINT "FK_4cd12406716be5c69591c8c7bc2" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "attendances"
            ADD CONSTRAINT "FK_ccb4752e27a2927234e1f3dc960" FOREIGN KEY ("session_id") REFERENCES "live_sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "attendances"
            ADD CONSTRAINT "FK_aa902e05aeb5fde7c1dd4ced2b7" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "attendances" DROP CONSTRAINT "FK_aa902e05aeb5fde7c1dd4ced2b7"
        `);
        await queryRunner.query(`
            ALTER TABLE "attendances" DROP CONSTRAINT "FK_ccb4752e27a2927234e1f3dc960"
        `);
        await queryRunner.query(`
            ALTER TABLE "live_sessions" DROP CONSTRAINT "FK_4cd12406716be5c69591c8c7bc2"
        `);
        await queryRunner.query(`
            ALTER TABLE "lesson_progress" DROP CONSTRAINT "FK_980e74721039ebe210fee2eeca2"
        `);
        await queryRunner.query(`
            ALTER TABLE "lesson_progress" DROP CONSTRAINT "FK_2374c15822383f7e5362e27d417"
        `);
        await queryRunner.query(`
            ALTER TABLE "enrollments" DROP CONSTRAINT "FK_b79d0bf01779fdf9cfb6b092af3"
        `);
        await queryRunner.query(`
            ALTER TABLE "enrollments" DROP CONSTRAINT "FK_ff997f5a39cd24a491b9aca45c9"
        `);
        await queryRunner.query(`
            ALTER TABLE "courses" DROP CONSTRAINT "FK_4fdc83dd6b261101401ec259342"
        `);
        await queryRunner.query(`
            ALTER TABLE "modules" DROP CONSTRAINT "FK_0a00005552998b16b7e89340843"
        `);
        await queryRunner.query(`
            ALTER TABLE "lessons" DROP CONSTRAINT "FK_35fb2307535d90a6ed290af1f4a"
        `);
        await queryRunner.query(`
            ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4"
        `);
        await queryRunner.query(`
            DROP TABLE "attendances"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_live_sessions_course_id_starts_at"
        `);
        await queryRunner.query(`
            DROP TABLE "live_sessions"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."live_session_status"
        `);
        await queryRunner.query(`
            DROP TABLE "lesson_progress"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."progress_state"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_enrollments_course_id"
        `);
        await queryRunner.query(`
            DROP TABLE "enrollments"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."enrollment_status"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_courses_instructor_id"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_courses_status"
        `);
        await queryRunner.query(`
            DROP TABLE "courses"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."course_status"
        `);
        await queryRunner.query(`
            DROP TABLE "modules"
        `);
        await queryRunner.query(`
            DROP TABLE "lessons"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."lesson_type"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_refresh_tokens_user_id"
        `);
        await queryRunner.query(`
            DROP TABLE "refresh_tokens"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."user_role"
        `);
    }

}
