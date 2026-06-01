-- The dashboard uses aggregate queries (total income, total expense).
-- By default, Hasura disables these for non-admin roles.

-- Steps to enable:
-- 1. In the Hasura console, go to Data -> Transactions -> Permissions.
-- 2. Click on the funnel icon (Select) for the 'user' role.
-- 3. Scroll to the bottom of the permission settings.
-- 4. Check the box that says: "Allow aggregation queries".
-- 5. Click "Save Permissions".

-- This will allow the GET_DASHBOARD_DATA query to return the summarized spending data.
