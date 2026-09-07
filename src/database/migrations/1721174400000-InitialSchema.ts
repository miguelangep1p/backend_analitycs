import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1721174400000 implements MigrationInterface {
  name = "InitialSchemaCore";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(
      `CREATE TYPE "event_type_enum" AS ENUM ('view','cart','purchase')`,
    );
    await queryRunner.query(
      `CREATE TYPE "import_status_enum" AS ENUM ('PENDING','PROCESSING','COMPLETED','COMPLETED_WITH_ERRORS','FAILED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "model_status_enum" AS ENUM ('AVAILABLE','UNAVAILABLE','DISABLED')`,
    );
    await queryRunner.query(`CREATE TABLE "customers" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "external_user_id" bigint NOT NULL UNIQUE,
      "first_event_at" timestamptz, "last_event_at" timestamptz, "total_events" bigint NOT NULL DEFAULT 0,
      "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`CREATE TABLE "import_jobs" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "filename" varchar NOT NULL,
      "status" import_status_enum NOT NULL DEFAULT 'PENDING', "total_rows" bigint NOT NULL DEFAULT 0,
      "valid_rows" bigint NOT NULL DEFAULT 0, "invalid_rows" bigint NOT NULL DEFAULT 0,
      "duplicate_rows" bigint NOT NULL DEFAULT 0, "progress_percentage" numeric(5,2) NOT NULL DEFAULT 0,
      "error_message" text, "started_at" timestamptz, "finished_at" timestamptz,
      "created_at" timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`CREATE TABLE "import_errors" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "import_job_id" uuid NOT NULL,
      "row_number" bigint NOT NULL, "raw_data" jsonb NOT NULL, "error_code" varchar NOT NULL,
      "error_message" text NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "fk_import_errors_job" FOREIGN KEY ("import_job_id") REFERENCES "import_jobs"("id") ON DELETE CASCADE
    )`);
    await queryRunner.query(`CREATE TABLE "ecommerce_events" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "customer_id" uuid NOT NULL,
      "external_user_id" bigint NOT NULL, "event_time" timestamptz NOT NULL,
      "event_type" event_type_enum NOT NULL, "product_id" bigint, "category_id" bigint,
      "category_code" varchar, "brand" varchar, "price" numeric(18,4), "user_session" varchar,
      "row_hash" varchar NOT NULL UNIQUE, "import_job_id" uuid NOT NULL,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "fk_events_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT,
      CONSTRAINT "fk_events_job" FOREIGN KEY ("import_job_id") REFERENCES "import_jobs"("id") ON DELETE RESTRICT
    )`);
    await queryRunner.query(`CREATE TABLE "feature_snapshots" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "customer_id" uuid NOT NULL, "cutoff_date" timestamptz NOT NULL,
      "days_since_last_activity" integer NOT NULL CHECK ("days_since_last_activity" >= 0),
      "days_since_last_purchase" integer NOT NULL CHECK ("days_since_last_purchase" >= 0),
      "historical_conversion_rate numeric(8,6) NOT NULL CHECK ("historical_conversion_rate" >= 0 AND "historical_conversion_rate" <= 1),
      "days_since_last_cart" integer NOT NULL CHECK ("days_since_last_cart" >= 0),
      "never_purchased" boolean NOT NULL, "views_last_30_days" integer NOT NULL CHECK ("views_last_30_days" >= 0),
      "carts_last_30_days" integer NOT NULL CHECK ("carts_last_30_days" >= 0),
      "previous_purchases" integer NOT NULL CHECK ("previous_purchases" >= 0),
      "sessions_last_30_days" integer NOT NULL CHECK ("sessions_last_30_days" >= 0),
      "created_at" timestamptz NOT NULL DEFAULT now(),

      CONSTRAINT "uq_feature_customer_cutoff" UNIQUE ("customer_id","cutoff_date"),
      CONSTRAINT "fk_features_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE
    )`);
    await queryRunner.query(`CREATE TABLE "model_versions" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "model_key" varchar NOT NULL UNIQUE,
      "model_name" varchar NOT NULL, "algorithm" varchar NOT NULL, "version" varchar NOT NULL,
      "threshold" numeric(8,6) NOT NULL CHECK ("threshold" >= 0 AND "threshold" <= 1),
      "feature_order" jsonb NOT NULL, "status" model_status_enum NOT NULL, "metadata" jsonb NOT NULL,
      "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`CREATE TABLE "predictions" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "customer_id" uuid NOT NULL,
      "feature_snapshot_id" uuid NOT NULL, "model_version_id" uuid NOT NULL, "cutoff_date" timestamptz NOT NULL,
      "probability" numeric(10,8) NOT NULL CHECK ("probability" >= 0 AND "probability" <= 1),
      "predicted_class" integer NOT NULL CHECK ("predicted_class" IN (0,1)),
      "threshold" numeric(8,6) NOT NULL CHECK ("threshold" >= 0 AND "threshold" <= 1),
      "input_features" jsonb NOT NULL, "model_response" jsonb NOT NULL,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "fk_predictions_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT,
      CONSTRAINT "fk_predictions_features" FOREIGN KEY ("feature_snapshot_id") REFERENCES "feature_snapshots"("id") ON DELETE RESTRICT,
      CONSTRAINT "fk_predictions_model" FOREIGN KEY ("model_version_id") REFERENCES "model_versions"("id") ON DELETE RESTRICT
    )`);
    const indexes = [
      `CREATE INDEX "idx_customers_external_user" ON "customers" ("external_user_id")`,
      `CREATE INDEX "idx_events_customer_time" ON "ecommerce_events" ("customer_id","event_time")`,
      `CREATE INDEX "idx_events_external_time" ON "ecommerce_events" ("external_user_id","event_time")`,
      `CREATE INDEX "idx_events_type" ON "ecommerce_events" ("event_type")`,
      `CREATE INDEX "idx_events_session" ON "ecommerce_events" ("user_session")`,
      `CREATE INDEX "idx_events_import" ON "ecommerce_events" ("import_job_id")`,
      `CREATE INDEX "idx_import_errors_job" ON "import_errors" ("import_job_id")`,
      `CREATE INDEX "idx_features_customer_cutoff" ON "feature_snapshots" ("customer_id","cutoff_date")`,
      `CREATE INDEX "idx_predictions_customer_created" ON "predictions" ("customer_id","created_at")`,
      `CREATE INDEX "idx_predictions_model" ON "predictions" ("model_version_id")`,
    ];
    for (const statement of indexes) await queryRunner.query(statement);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "predictions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "model_versions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "feature_snapshots"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ecommerce_events"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "import_errors"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "import_jobs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "customers"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "model_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "import_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "event_type_enum"`);
  }
}
