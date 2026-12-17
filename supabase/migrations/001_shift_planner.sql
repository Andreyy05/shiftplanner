-- Tabulka pro cloudovou synchronizaci dat aplikace Směny (Shift Planner)
CREATE TABLE IF NOT EXISTS public.shift_planner_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shift_planner_state ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shift_planner_state TO authenticated;

CREATE POLICY "shift_planner_select_own"
  ON public.shift_planner_state
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "shift_planner_insert_own"
  ON public.shift_planner_state
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "shift_planner_update_own"
  ON public.shift_planner_state
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "shift_planner_delete_own"
  ON public.shift_planner_state
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);