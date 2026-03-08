
-- Fix overly permissive ALL policy on energy_patterns
DROP POLICY "Users can manage their own energy patterns" ON public.energy_patterns;

CREATE POLICY "Users can insert their own energy patterns"
  ON public.energy_patterns FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own energy patterns"
  ON public.energy_patterns FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own energy patterns"
  ON public.energy_patterns FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
