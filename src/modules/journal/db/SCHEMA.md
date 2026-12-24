# journal: database

SQL: `supabase/migrations/20261223100000_journal__init.sql`. Module row: `20261219120200_journal__register.sql` (disabled).

## journal_entries

| Column     | Rule                                          |
| ---------- | --------------------------------------------- |
| id         | uuid, generated                               |
| user_id    | owner, `auth.uid()`, deleted with the account |
| title      | 1 to 200 characters                           |
| body       | up to 20000 characters                        |
| created_at | set by the database                           |
| updated_at | set by the database on every change (trigger) |

A person can write only `title` and `body`; anonymous visitors have no access.

## Policies

- Read: own rows, also while the module is closed.
- Insert, update, delete: own rows and `module_is_enabled('journal')` (admins always pass that check, but still only see their own rows).
