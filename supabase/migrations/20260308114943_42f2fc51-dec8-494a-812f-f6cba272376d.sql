
DROP POLICY "System can insert conversions" ON public.micro_package_conversions;
CREATE POLICY "Authenticated users can insert conversions" ON public.micro_package_conversions FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
