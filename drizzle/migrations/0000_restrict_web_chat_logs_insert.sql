DROP POLICY IF EXISTS "Service role can insert web_chat_logs" ON public.web_chat_logs;

REVOKE INSERT, UPDATE ON public.web_chat_logs FROM anon, authenticated;
REVOKE SELECT, DELETE ON public.web_chat_logs FROM anon;
GRANT ALL ON public.web_chat_logs TO service_role;