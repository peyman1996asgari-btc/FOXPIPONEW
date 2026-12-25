# journal: database

SQL, in order: `20261223100000_journal__init.sql`, then `20261224100000_journal__trades.sql`.
Module row: `20261219120200_journal__register.sql` (disabled).

## journal_entries

| Column                                                  | Rule                                           |
| ------------------------------------------------------- | ---------------------------------------------- |
| id                                                      | uuid, generated                                |
| user_id                                                 | owner, `auth.uid()`, deleted with the account  |
| title                                                   | 1 to 200 characters                            |
| body                                                    | up to 20000 characters                         |
| created_at, updated_at                                  | set by the database                            |
| symbol, direction                                       | nullable; a row with a symbol is a trade       |
| volume, entry_price, exit_price, stop_loss, take_profit | nullable, positive                             |
| pnl                                                     | nullable net result in USD                     |
| commission, swap                                        | nullable; commission is a cost, swap is signed |
| traded_at, followed_plan, emotion                       | nullable                                       |

A person cannot write id, user_id, created_at or updated_at; anonymous visitors have no access.

## Policies

- Read: own rows, also while the module is closed.
- Insert, update, delete: own rows and `module_is_enabled('journal')` (admins always pass that check, but still only see their own rows).
