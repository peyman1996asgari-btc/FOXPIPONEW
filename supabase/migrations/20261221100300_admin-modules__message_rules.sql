-- M6 admin-modules: the status message must be {"fa": "...", "en": "..."} with at most 280 characters per language
-- (architecture 9.2). The bootstrap only limited the byte size. Existing rows have no message, so the check passes.

alter table public.module_state add constraint module_state_message_shape check (
  message is null
  or (
    jsonb_typeof(message) = 'object'
    and char_length(coalesce(message ->> 'fa', '')) <= 280
    and char_length(coalesce(message ->> 'en', '')) <= 280
  )
);
