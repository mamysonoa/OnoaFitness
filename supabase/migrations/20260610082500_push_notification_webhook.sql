-- Enable pg_net extension for outbound HTTP requests
create extension if not exists pg_net with schema extensions;

-- Function to send Webhook to n8n on new notification
create or replace function public.handle_new_notification_push()
returns trigger
language plpgsql
security definer
as $$
begin
  perform net.http_post(
    url := 'https://n8n-5s3f.onrender.com/webhook/push-trigger',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := json_build_object(
      'record', row_to_json(NEW)
    )::jsonb
  );
  return NEW;
end;
$$;

-- Trigger to call the function on insert
drop trigger if exists on_notification_created on public.notifications;
create trigger on_notification_created
  after insert on public.notifications
  for each row execute function public.handle_new_notification_push();
