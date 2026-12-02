-- SOC · Fase 3: retired equipment stays in the catalog (past quotes and
-- conversation_product_events keep their label) but the bot and new quotes no
-- longer offer it. Additive: every existing row stays active.
ALTER TABLE public.product_catalog
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
