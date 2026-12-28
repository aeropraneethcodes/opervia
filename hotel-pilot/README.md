# Stayline Manager

Stayline runs shift handovers, manager escalation and training for a small hotel portfolio. The four sample hotels, their procedures, portraits and performance records are fictional. Sample activity stays in browser storage. Never enter guest identifiers, financial data or credentials.

## First run

- Open the landing page and choose **Explore demo**. Pick **Employee** to practice with Alex, then switch to **Owner** and open **Approvals**. A passed exercise needs a separate observation on shift. A follow-up opens seven days after sign-off.
- To start a pilot, choose **Create account** on the landing page. Enter your email and a new Stayline password, and continue to the workspace. Signed-in users can create one portfolio or redeem an invitation. No sample data is imported. The first creator is the portfolio owner.
- Add a procedure in **Knowledge base**. Review the extracted text, property, department and title before publishing. Approval replaces an earlier version with the same title at the same property. Withdrawn versions stop appearing in staff answers. PDF imports require selectable text. Only the text and file name are saved.
- Add teammates from **Team**. An invitation code can be used once within seven days. Teammates use their own Stayline sign-in and select Join a team. Share codes privately.
- A full onboarding path includes four practice exercises and the returning path includes two. These are generic coaching examples. Review them against local rules before use. The 12 starter scenarios are in lib/cases.ts.
- Use the refresh control for other team members’ changes. Reports and replies remain inside the workspace. There is no SMS, emergency dispatch, guest messaging, booking or property management system integration.
- Live actions are automatically recorded in a separate pilot_events table. **Reports** shows activity totals and exports pseudonymous event CSVs. Use **Log observation** for timed, comparable tasks and export the observation CSV separately. Sample data is only a demonstration. Compare like tasks under similar conditions before drawing conclusions.

## Accounts

- Email addresses serve as usernames. Stayline uses email for password reset links once the mail service is configured. Never enter an email-provider password. Access to an existing hotel depends on a single-use invitation or a confirmed previous membership.
- Password reset links expire after 30 minutes and work once. Resetting a password revokes existing sessions. The server stores salted password hashes and hashes of reset tokens.
- On a shared computer, leave **Keep me signed in for 30 days** unchecked and sign out after your shift. This mode keeps the session in one tab for up to 12 hours with a 45-minute inactivity limit.
- On a personal device, select **Keep me signed in for 30 days** during sign-in or registration. Reopening Stayline in the same browser opens the hotel workspace automatically. The session uses a secure, host-only HttpOnly cookie and a matching public label in browser storage. Signing out removes the remembered sign-in. Clearing site data also stops automatic sign-in.
- The hotel database retains submitted actions and assigned training progress across logins. Unsubmitted form text and free practice are separate. Demo activity stays in that browser. The database, session credentials and hotel records are excluded from the source repository.
- The overview light follows Eastern Time. Use the sun or moon to preview the day or evening palette in this tab. Entry and overview branding use the shared Stayline logo.

## Application

- The app uses React and a Vinext Worker. The server checks the Stayline session, permissions and membership for every action. Roles include portfolio owner, property manager, department supervisor and employee.
- The signed-in API is app/api/operations/route.ts. Drizzle stores each portfolio as a versioned record in the DB binding. Writes compare revisions and reject stale updates. There is a 1.7 MB portfolio limit. The most recent 400 queries and 400 activity entries are kept per portfolio. This is a small pilot architecture. Move to per-entity records, establish backups and set a retention policy before larger deployments.
- Ask Stayline uses property-scoped search, exact approved excerpts and built-in tools. Examples include “Who is overdue for training?”, “What should I teach Alex Rivera?”, “Show the last handover” and “Create a lesson about early check-in.” Treat search results as references. The system cannot verify a hotel rule outside the approved text.
- The optional Claude passage selector is disabled unless both ANTHROPIC_API_KEY and ANTHROPIC_MODEL are configured as server environment values. Enabling it sends a question and up to five candidate excerpts to Anthropic for ranking. Check your data handling rules first. No key belongs in source or a browser. The selector cannot generate policy answers or write records. The demo always uses built-in search.
- Operations, due dates and report times use Eastern Time. An active shift is required to add a checklist item. Shift leaders can review and close issues. Managers can draft a practice exercise from a resolved report. A human reviews the choices before publishing.

## Run a local copy

Use Node 24 and run these commands from the directory containing this README. Local test data belongs to the local database. Never copy a real hotel's database into the repository.

```sh
npm ci
npm run build
# Apply migrations once to an empty local database. On an existing one, run only pending files.
for migration in drizzle/*.sql
do
  node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$migration" || break
done
npm run dev
```

Open the local URL printed by the development server. Use localhost or HTTPS for persistent sign-in. The cloud pilot is deployed separately. Updating this source copy on GitHub does not change the live app or its records.

## Validation

Use Node 24 for the local test suite. The integration harness runs an in-memory SQLite database with test identities. It exercises the same API route as the deployed app.

```sh
node --import tsx --test tests/*.test.mjs
node tests/accounts.mjs
node tests/integration.mjs
node node_modules/typescript/bin/tsc --noEmit
```

The hosting configuration in config/hosting.json names the DB binding. The build produces the Worker and client assets. The PDF worker in public/ must match the pinned pdfjs-dist legacy build. Font and PDF licenses accompany their local assets.


## Pilot protocol

Choose a property, one repeatable task and a consistent success rubric. Record baseline and Stayline observations with comparable staff experience and conditions. Log minutes, assists and first independent response accuracy. Capture sample size and dates, report missing data, and avoid claiming causation from a small uncontrolled pilot. Activity counts describe usage, and assignment scores alone do not establish on-shift independence. Avoid guest information. CSV participant IDs are pseudonymous and should be treated as internal data.

## Configure password reset email

Stayline uses Resend to deliver reset links to the email address on the account.

1. Create a Resend account and verify a sending domain in its dashboard. Add the DNS records Resend provides. A Gmail address can receive the links, but it cannot serve as your verified sending domain.
2. Create a sending-only Resend API key. In Cloudflare, open Workers & Pages → opervia → Settings → Variables and Secrets. Add `RESEND_API_KEY` as a secret.
3. Add `RESET_FROM_EMAIL` as a secret, for example `Stayline <reset@your-verified-domain.com>`. Use your actual verified sender.
4. Optionally add `STAYLINE_PUBLIC_ORIGIN` as a secret to your HTTPS site origin, such as `https://stayline.example.com`. The default is the current workers.dev address. Update it if you move to a custom domain.
5. Deploy the Worker and test **Forgot password?** with an account you control. Check the Resend delivery logs if the message does not arrive.

Never commit the API key to GitHub. Reset links are single-use, expire after 30 minutes, and invalidate all existing sessions when used. Existing recovery keys are no longer accepted.

## Google sign-in

Google sign-in uses Firebase Authentication project `stayline-c4331`. Enable Google in Firebase Authentication and add the deployed hostname under Authorized domains. The Worker verifies Firebase ID tokens and creates normal Stayline sessions. Existing password accounts must enter their Stayline password to link Google. Hotel access remains subject to Stayline permissions.

Before deploying, add `FIREBASE_WEB_API_KEY` to the Cloudflare Worker’s runtime Variables and Secrets using the Firebase web API key. The browser receives this key to use Firebase Authentication, so it is public at runtime. Restrict the key to the required Firebase APIs in Google Cloud and review its application restrictions. Use a separate restricted key for other Google APIs. If the old key was unrestricted or abused, rotate it in Google Cloud and update the Worker value. Never commit OAuth client secrets or service account private keys. Verify new and existing accounts after deployment.
