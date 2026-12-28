# Farm profiles: staging checks

`farm_profiles.sql` was applied in an isolated staging project and checked with database-level simulated user-isolation tests. Review its assumptions against the live schema before any production use. It depends on the reviewed profile role model, preserves existing records and refuses to adopt an unrelated table of the same name.

In staging, apply it only after the account-security migration is tested. Register two independent farmers and one non-farmer. Farmer A should create a farm and see it after signing out and in. Farmer B must not be able to read A's farm by querying the table directly with B's token or by guessing its ID. Anonymous users and non-farmers must not be able to insert a farm; direct client updates and deletes must be denied. Try signing out or switching accounts during a request and verify the previous account's farm list disappears. Also test valid names and locations, whitespace-only input, and the length limits.

The initial feature supports creating and listing a name and location. Editing, deleting, crop and livestock records, and attaching AI analyses to a farm are not included. Independent signed-in-user browser tests remain outstanding.
