-- SOC · Fase 4: pumps and accessories. Additive. A workshop without rows in
-- parts_catalog (every other one) behaves exactly as before.

-- Machine data the accessory compatibility rules need, and the code that
-- replaces a retired one. Empty until the client delivers them.
ALTER TABLE public.product_catalog
  ADD COLUMN IF NOT EXISTS replaced_by text,
  ADD COLUMN IF NOT EXISTS outlet_connection text,
  ADD COLUMN IF NOT EXISTS nozzle_size text;

CREATE TABLE IF NOT EXISTS public.parts_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workshop_id uuid NOT NULL REFERENCES public.workshops(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('bomba', 'accesorio')),
  code text NOT NULL,
  code_normalized text NOT NULL,
  equivalent_codes text[] NOT NULL DEFAULT '{}',
  name text,
  internal_description text,          -- never shown to the customer
  family text NOT NULL,
  part_type text,
  phase smallint,                     -- accessories: 1 = the bot may offer it
  brand text,
  model text,
  manufacturer_code text,
  pressure_bar numeric,
  flow_lmin numeric,
  temp_max numeric,
  connections text,
  nozzle_size text,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,   -- other public data
  used_in text[] NOT NULL DEFAULT '{}',       -- pumps: documented machines
  datasheet_file text,
  datasheet_blocked boolean NOT NULL DEFAULT false,
  publishable boolean NOT NULL DEFAULT false, -- only an exact "Sí" in the client's master
  publishable_note text,
  source_file text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workshop_id, kind, code)
);
CREATE INDEX IF NOT EXISTS idx_parts_catalog_publishable ON public.parts_catalog (workshop_id, publishable);

GRANT SELECT ON public.parts_catalog TO authenticated;
GRANT ALL ON public.parts_catalog TO service_role;
ALTER TABLE public.parts_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Workshop members can view their parts" ON public.parts_catalog;
CREATE POLICY "Workshop members can view their parts" ON public.parts_catalog
  FOR SELECT TO authenticated
  USING (workshop_id = public.get_user_workshop_id(auth.uid()) OR public.is_superadmin(auth.uid()));

DROP POLICY IF EXISTS "Superadmins manage parts" ON public.parts_catalog;
CREATE POLICY "Superadmins manage parts" ON public.parts_catalog
  FOR ALL TO authenticated
  USING (public.is_superadmin(auth.uid())) WITH CHECK (public.is_superadmin(auth.uid()));

DROP TRIGGER IF EXISTS update_parts_catalog_updated_at ON public.parts_catalog;
CREATE TRIGGER update_parts_catalog_updated_at
  BEFORE UPDATE ON public.parts_catalog
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
