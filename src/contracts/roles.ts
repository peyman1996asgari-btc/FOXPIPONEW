/** Roles. "user" is implicit for every signed-in person; "admin" and "owner" come from the user_roles table. */
export type Role = 'user' | 'admin' | 'owner';
