-- Enable realtime for business_services table so clients see updates immediately
ALTER PUBLICATION supabase_realtime ADD TABLE public.business_services;