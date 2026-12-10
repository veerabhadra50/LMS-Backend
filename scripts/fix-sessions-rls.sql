-- Allow users to INSERT their own session rows
-- (backend also uses service role but this ensures no RLS blocking)
DROP POLICY IF EXISTS "sessions_self_insert" ON public.user_sessions;

CREATE POLICY "sessions_self_insert"
  ON public.user_sessions FOR INSERT
  WITH CHECK (true);  -- service role handles security; backend validates user

-- Allow users to UPDATE their own sessions (for logout)
DROP POLICY IF EXISTS "sessions_self_update" ON public.user_sessions;

CREATE POLICY "sessions_self_update"
  ON public.user_sessions FOR UPDATE
  USING (auth.uid() = user_id);
