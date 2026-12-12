# Initial super-admin provisioning

The application intentionally does not allow public registration or the normal user-management screen to grant super-admin privileges.

## Safe setup sequence

1. Create the academy's dedicated Neon project and enable Neon Managed Auth.
2. Configure the app and register the owner account through the normal registration page.
3. Verify the owner's email and confirm that the student profile was provisioned.
4. Connect to the academy's development database using a direct, non-pooled connection.
5. Review the target account before changing its role:

```sql
SELECT id, email, full_name, role, is_active
FROM profiles
WHERE lower(email) = lower('REPLACE_WITH_OWNER_EMAIL');
```

6. Only after verifying that the row belongs to the intended owner, promote that one account:

```sql
BEGIN;

UPDATE profiles
SET role = 'super_admin', updated_at = NOW()
WHERE lower(email) = lower('REPLACE_WITH_OWNER_EMAIL')
  AND is_active = TRUE;

COMMIT;
```

7. Confirm that exactly the intended account now has the super-admin role, then sign out and sign back in.

Do not run the update if the SELECT returns no row or more than one row. The email column is unique, so more than one row indicates a schema/data problem that must be resolved first.

## Additional super-admins

Additional super-admin access should be granted only through a reviewed owner-controlled database operation with an audit record. Do not expose super-admin promotion in public registration or ordinary instructor/student administration.

Never paste database credentials into chat, commit them, or reuse credentials from DON SENTINEL.
