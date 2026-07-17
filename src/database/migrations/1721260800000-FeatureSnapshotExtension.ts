import { MigrationInterface, QueryRunner } from "typeorm";

export class FeatureSnapshotExtension1721260800000 implements MigrationInterface {
  name = "FeatureSnapshotExtension1721260800000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "feature_snapshots" ADD COLUMN IF NOT EXISTS "days_since_last_cart" integer NOT NULL DEFAULT 0 CHECK ("days_since_last_cart" >= 0)`);
    await queryRunner.query(`ALTER TABLE "feature_snapshots" ADD COLUMN IF NOT EXISTS "historical_conversion_rate" numeric(8,6) NOT NULL DEFAULT 0 CHECK ("historical_conversion_rate" >= 0 AND "historical_conversion_rate" <= 1)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "feature_snapshots" DROP COLUMN IF EXISTS "historical_conversion_rate"`);
    await queryRunner.query(`ALTER TABLE "feature_snapshots" DROP COLUMN IF EXISTS "days_since_last_cart"`);
  }
}
