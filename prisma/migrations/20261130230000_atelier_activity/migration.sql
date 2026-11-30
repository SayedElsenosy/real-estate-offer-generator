CREATE TABLE IF NOT EXISTS atelier_stock_snapshot (
 project_id text PRIMARY KEY REFERENCES "Project"(id) ON DELETE CASCADE,
 source_key text NOT NULL, observed_ms bigint NOT NULL, units jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS atelier_notifications (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, project_id text NOT NULL REFERENCES "Project"(id) ON DELETE CASCADE,
 kind text NOT NULL, unit_code text NOT NULL DEFAULT '', floor text NOT NULL DEFAULT '', old_value text, new_value text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS atelier_notifications_recent ON atelier_notifications(created_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS atelier_usage_daily (
 day date NOT NULL, metric text NOT NULL, project_id text NOT NULL DEFAULT '', dimension text NOT NULL DEFAULT '', value text NOT NULL DEFAULT '', total bigint NOT NULL DEFAULT 0,
 PRIMARY KEY(day,metric,project_id,dimension,value)
);
CREATE TABLE IF NOT EXISTS atelier_browser_daily (
 day date NOT NULL, browser_id uuid NOT NULL, PRIMARY KEY(day,browser_id)
);
CREATE OR REPLACE FUNCTION atelier_observe_stock(p_project text,p_source text,p_ms bigint,p_units jsonb) RETURNS void LANGUAGE plpgsql AS $$
DECLARE prior atelier_stock_snapshot%ROWTYPE;
BEGIN
 IF jsonb_typeof(p_units)<>'object' OR p_units='{}'::jsonb THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('atelier-stock:'||p_project,0));
 SELECT * INTO prior FROM atelier_stock_snapshot WHERE project_id=p_project;
 IF NOT FOUND OR prior.source_key<>p_source THEN
  INSERT INTO atelier_stock_snapshot(project_id,source_key,observed_ms,units) VALUES(p_project,p_source,p_ms,p_units)
  ON CONFLICT(project_id) DO UPDATE SET source_key=EXCLUDED.source_key,observed_ms=EXCLUDED.observed_ms,units=EXCLUDED.units;
  RETURN;
 END IF;
 IF p_ms<=prior.observed_ms THEN RETURN; END IF;
 INSERT INTO atelier_notifications(project_id,kind,unit_code,floor,old_value,new_value)
 SELECT p_project,CASE WHEN old_u IS NULL THEN 'new_unit' WHEN (new_u->>'available')='true' THEN 'available' ELSE 'unavailable' END,new_u->>'code',new_u->>'floor',old_u->>'status',new_u->>'status'
 FROM (SELECT value AS new_u,prior.units->key AS old_u FROM jsonb_each(p_units)) x
 WHERE old_u IS NULL OR (old_u->>'available') IS DISTINCT FROM (new_u->>'available') OR (old_u->>'state') IS DISTINCT FROM (new_u->>'state');
 INSERT INTO atelier_notifications(project_id,kind,unit_code,floor,old_value,new_value)
 SELECT p_project,'price',new_u->>'code',new_u->>'floor',old_u->>'price',new_u->>'price'
 FROM (SELECT value AS new_u,prior.units->key AS old_u FROM jsonb_each(p_units)) x
 WHERE old_u->>'price' IS NOT NULL AND new_u->>'price' IS NOT NULL AND (old_u->>'price') IS DISTINCT FROM (new_u->>'price');
 UPDATE atelier_stock_snapshot SET observed_ms=p_ms,units=prior.units||p_units WHERE project_id=p_project;
END $$;
CREATE OR REPLACE FUNCTION atelier_plan_notice() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN INSERT INTO atelier_notifications(project_id,kind,new_value) VALUES(NEW."projectId",'plan_added',NEW.name); RETURN NEW;
 ELSIF TG_OP='DELETE' THEN
 IF EXISTS(SELECT 1 FROM "Project" WHERE id=OLD."projectId") THEN INSERT INTO atelier_notifications(project_id,kind,old_value) VALUES(OLD."projectId",'plan_removed',OLD.name); END IF; RETURN OLD;
 ELSE
 IF (to_jsonb(NEW)-'updatedAt') IS DISTINCT FROM (to_jsonb(OLD)-'updatedAt') THEN INSERT INTO atelier_notifications(project_id,kind,old_value,new_value) VALUES(NEW."projectId",'plan_changed',OLD.name,NEW.name); END IF; RETURN NEW;
 END IF;
END $$;
DROP TRIGGER IF EXISTS atelier_plan_notice_trigger ON "PaymentPlan";
CREATE TRIGGER atelier_plan_notice_trigger AFTER INSERT OR UPDATE OR DELETE ON "PaymentPlan" FOR EACH ROW EXECUTE FUNCTION atelier_plan_notice();
