-- Create approvals, audit_logs and idempotency support

CREATE TABLE IF NOT EXISTS approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  approver_id uuid,
  branch_id uuid,
  status text NOT NULL DEFAULT 'pending', -- pending|approved|rejected
  amount numeric,
  discount_pct numeric,
  reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure branches have approval thresholds (create column if not exists)
ALTER TABLE IF EXISTS branches ADD COLUMN IF NOT EXISTS approval_threshold_amount numeric DEFAULT 0;
ALTER TABLE IF EXISTS branches ADD COLUMN IF NOT EXISTS approval_threshold_pct numeric DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status, created_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  actor_id uuid,
  before jsonb,
  after jsonb,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  owner_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Notifications table for in-app and email notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  payload jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at);

-- Minimal stored procedure to apply approval atomically (simplified):
CREATE OR REPLACE FUNCTION fn_apply_approval(p_approval_id uuid, p_approver_id uuid, p_action text, p_notes text DEFAULT NULL)
RETURNS TABLE(result jsonb) AS $$
DECLARE
  app_row RECORD;
  before_snapshot jsonb;
  after_snapshot jsonb;
  approver_row RECORD;
  branch_row RECORD;
  threshold_amount numeric := 0;
  threshold_pct numeric := 0;
BEGIN
  -- Lock approval row
  SELECT * INTO app_row FROM approvals WHERE id = p_approval_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approval not found';
  END IF;

  IF app_row.status <> 'pending' THEN
    RAISE EXCEPTION 'Approval is not pending';
  END IF;

  before_snapshot := to_jsonb(app_row);

  -- Fetch approver info
  SELECT id, role, branch_id INTO approver_row FROM users WHERE id = p_approver_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approver user not found';
  END IF;

  -- Determine branch context
  IF app_row.branch_id IS NOT NULL THEN
    SELECT * INTO branch_row FROM branches WHERE id = app_row.branch_id;
  ELSE
    -- Try to find branch via related entity (procedure -> visit -> branch)
    IF app_row.entity_type = 'procedure' THEN
      SELECT v.branch_id INTO branch_row FROM procedures p JOIN visits v ON v.id = p.visit_id WHERE p.id = app_row.entity_id;
      IF branch_row.branch_id IS NOT NULL THEN
        SELECT * INTO branch_row FROM branches WHERE id = branch_row.branch_id;
      END IF;
    ELSIF app_row.entity_type = 'visit' THEN
      SELECT * INTO branch_row FROM visits WHERE id = app_row.entity_id;
    ELSIF app_row.entity_type = 'invoice' THEN
      SELECT v.branch_id INTO branch_row FROM invoices i JOIN visits v ON v.id = i.visit_id WHERE i.id = app_row.entity_id;
      IF branch_row.branch_id IS NOT NULL THEN
        SELECT * INTO branch_row FROM branches WHERE id = branch_row.branch_id;
      END IF;
    END IF;
  END IF;

  IF FOUND AND branch_row IS NOT NULL THEN
    threshold_amount := COALESCE(branch_row.approval_threshold_amount, 0);
    threshold_pct := COALESCE(branch_row.approval_threshold_pct, 0);
  END IF;

  -- Permission checks
  IF approver_row.role NOT IN ('admin','branch_manager') THEN
    RAISE EXCEPTION 'User is not authorized to approve';
  END IF;

  -- Escalation checks (branch_manager cannot approve above thresholds)
  IF approver_row.role = 'branch_manager' THEN
    IF app_row.amount IS NOT NULL AND app_row.amount > threshold_amount THEN
      RAISE EXCEPTION 'Amount exceeds branch manager threshold; escalate to admin';
    END IF;
    IF app_row.discount_pct IS NOT NULL AND app_row.discount_pct > threshold_pct THEN
      RAISE EXCEPTION 'Discount percent exceeds branch manager threshold; escalate to admin';
    END IF;
  END IF;

  IF p_action = 'approve' THEN
    UPDATE approvals
    SET approver_id = p_approver_id,
        status = 'approved',
        notes = COALESCE(p_notes, approvals.notes),
        updated_at = now()
    WHERE id = p_approval_id;

    -- Apply change for procedure discounts or free sessions
    IF app_row.entity_type = 'procedure' THEN
      IF app_row.type = 'discount' AND app_row.amount IS NOT NULL THEN
        UPDATE procedures
        SET discount = app_row.amount, updated_at = now()
        WHERE id = app_row.entity_id;
      ELSIF app_row.type = 'free_session' THEN
        UPDATE procedures
        SET is_free = true, updated_at = now()
        WHERE id = app_row.entity_id;
      END IF;
    END IF;

    -- TODO: handle invoice adjustments and credits if invoice already paid (accountant workflow)

  ELSIF p_action = 'reject' THEN
    UPDATE approvals
    SET approver_id = p_approver_id,
        status = 'rejected',
        notes = COALESCE(p_notes, approvals.notes),
        updated_at = now()
    WHERE id = p_approval_id;
  ELSE
    RAISE EXCEPTION 'Unknown action';
  END IF;

  SELECT * INTO app_row FROM approvals WHERE id = p_approval_id;
  after_snapshot := to_jsonb(app_row);

  INSERT INTO audit_logs(entity_type, entity_id, action, actor_id, before, after)
  VALUES('approval', p_approval_id, p_action, p_approver_id, before_snapshot, after_snapshot);

  RETURN QUERY SELECT jsonb_build_object('approval', to_jsonb(app_row))::jsonb;
END;
$$ LANGUAGE plpgsql;
