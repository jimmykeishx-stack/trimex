# Farmer AI history: staging instructions

`ai_history.sql` was applied in an isolated staging project and checked with database-level simulated user-isolation tests. Those checks do not replace testing with independently signed-in users. Review the profiles schema and account-security migration before applying it elsewhere. Inspect any existing table of the same name before proceeding; the migration stops rather than adopting an unrelated table.

The table stores only the fourteen written analysis fields and a timestamp. It does not store the user's image or an image URL. Farmers can read and delete only their own results, and only users with the `FARMER` profile role may insert new results. The database does not prove that a saved result was produced by the AI provider; it is private, user-saved content, not a certified diagnosis. Deleting a user's account also removes their saved analyses.

In staging, test with two independently registered farmers and at least one non-farmer:

1. Farmer A analyzes a real test photo, saves the result, signs out, signs back in and opens it. Confirm the image is not saved or returned from the history table.
2. Farmer B cannot read, insert under, update or delete Farmer A's rows, including by calling Supabase directly with B's authenticated token and A's known row ID. Anonymous users and the non-farmer cannot insert rows; no ordinary user can update a result.
3. Farmer A can delete their result; B's results remain unchanged. Verify account switching clears the previous user's history immediately. Try save and delete while switching sessions.
4. Verify unexpected keys, non-string values, excessive text and image/URL fields are rejected. Check sign-up, role approval and existing catalogue access still work.
5. Confirm a failed or missing migration shows an error instead of claiming a save succeeded. Check public `/ai` continues to work without storing a history entry.

Farm and crop associations are not implemented: the repository does not currently provide confirmed production farm or crop tables. This migration must not be applied to production until staging permission tests pass and the live schema is inspected.
