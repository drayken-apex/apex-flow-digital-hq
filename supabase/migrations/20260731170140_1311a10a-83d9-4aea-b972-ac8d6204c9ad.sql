UPDATE public.leads l SET status = s.status FROM (
  SELECT id, CASE WHEN rn = 1 THEN 'new'::lead_status ELSE 'contacted'::lead_status END AS status
  FROM (SELECT id, row_number() OVER (ORDER BY created_at DESC) AS rn FROM public.leads) x
) s WHERE l.id = s.id;