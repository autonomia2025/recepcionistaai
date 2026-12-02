-- SOC · Fase 2: the bot of SOC never gives prices or ranges.
-- workshops.features.hide_prices is read by build-ai-reply and
-- analyze-conversation. Any other workshop keeps it absent (= false).
-- product_catalog.price_min / price_max are not touched: quotes still use them.
-- Rollback: UPDATE public.workshops SET features = features - 'hide_prices' WHERE id = '610fb257-a649-4115-b944-21f31e7952db';
UPDATE public.workshops
SET features = coalesce(features, '{}'::jsonb) || '{"hide_prices": true}'::jsonb
WHERE id = '610fb257-a649-4115-b944-21f31e7952db'::uuid
  AND coalesce((features ->> 'hide_prices')::boolean, false) = false;

-- Emails to sellers (requests assigned later, and retries): every 5 minutes.
-- Same chain as the other tasks; commercial workshops only.
-- Rollback: SELECT cron.unschedule('lead-emails');
DO $cron$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('lead-emails', '1-56/5 * * * *', $job$SELECT public.invoke_scheduled_task('lead-emails')$job$);
  ELSE
    RAISE NOTICE 'pg_cron no está disponible: los correos pendientes no se programaron';
  END IF;
END
$cron$;

CREATE INDEX IF NOT EXISTS idx_internal_notification_logs_request
  ON public.internal_notification_logs (service_request_id)
  WHERE service_request_id IS NOT NULL;

-- Previous versions of a bot prompt, so a change can be undone from SQL.
-- Written only by the scripts that update a prompt. The repository is public:
-- prompt texts never go in migrations.
CREATE TABLE IF NOT EXISTS public.bot_prompt_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workshop_id uuid NOT NULL REFERENCES public.workshops(id) ON DELETE CASCADE,
  system_prompt text,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.bot_prompt_history TO authenticated;
GRANT ALL ON public.bot_prompt_history TO service_role;
ALTER TABLE public.bot_prompt_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Superadmin reads prompt history" ON public.bot_prompt_history;
CREATE POLICY "Superadmin reads prompt history" ON public.bot_prompt_history
  FOR SELECT TO authenticated USING (public.is_superadmin(auth.uid()));
