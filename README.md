# Opervia

[Open Opervia](https://opervia-hotel-pilot.nativepitch10.chatgpt.site/) · [Explore the demo](https://opervia-hotel-pilot.nativepitch10.chatgpt.site/?demo=1) · [Hotel pilot source](./hotel-pilot/)

Opervia helps hotel teams run a shift, pass work to the next person and turn recurring questions into short practice exercises. Managers can review training, invite staff and export activity from Reports.

## Hotel pilot

The current web app lives in [hotel-pilot](./hotel-pilot/README.md). Create an account using an email address and a separate Opervia password. Save the recovery key privately. Hotel owners can create a workspace. Employees join with a private invitation from their manager.

On a personal device, select **Keep me signed in for 30 days** to reopen the workspace automatically. Leave it unchecked on shared computers. The hosted database saves submitted work independently of sign-in preferences. This repository contains the application source, migrations, tests and sample data. Live account and hotel records stay in the hosted database.

## Original laptop demo

Opervia helps a hotel supervisor turn recurring questions into role-specific practice. A trainee works through a fictional shift, asks for help and looks up local procedures. The supervisor verifies the skill on shift and checks again after a week. The training app has no access to guest records or live hotel systems.

## Run the laptop demo

Use Node.js 22 or newer. The prebuilt ZIP includes all client assets. Unzip it, open Terminal in the extracted folder and run `node serve.mjs`. Then open http://127.0.0.1:4327/ in a browser on that computer. On a Mac with Node installed, Start Opervia.command opens the local address for you. Keep the terminal open. Press Control+C to stop.

When starting from GitHub source, build once in the repository folder.

```shell
npm ci
npm run build
npm test
npm start
```

This is a local server app. Opening index.html directly or deploying the folder to GitHub Pages will not run the sign-in service.

## Present in two tabs

1. Choose **Create sign-in codes**. Save both privately, then open the manager workspace to activate the pair. Keep the manager code off screen during the demo. There is no automatic manager code recovery.
2. Open the same address in a second tab. Sign in with the employee code. Each tab holds one role in memory until you sign out, reload or leave it idle for 30 minutes.
3. Choose **Start practice**. In this fictional early arrival case, select R-042, then 112. Request supervisor approval. Hotel policies vary. Have the owner identify what would be different at their desk.
4. In the manager tab, use **Refresh workspace** in the top bar. Alex now needs observation. Open the employee review to see what remains. Practice alone never grants sign-off.
5. In **Inbox**, answer the sample question. Choose **Turn into exercise**, review the text, enter three choices, mark the correct answer, add an explanation and publish. Refresh the employee tab to see the new assignment.
6. Review **Workforce analytics**. The sample data illustrates how coaching minutes, first responses and time to sign-off are calculated. The figures do not describe an actual hotel.

## Data and scope

Use fictional names and cases. Two properties are placeholders. System labels are unverified examples, with no PMS connection, endorsement or brand-specific instructions. Replace sample policies with reviewed content before a supervised trial. This local copy has its own data and codes, separate from any hosted version.

The app listens on IPv4 loopback only. It stores a versioned JSON record in the hidden .opervia folder, including code digests. Anyone who controls the laptop or its files may be able to read or alter the record. Keep .opervia and downloaded sign-in files private. Never upload a used demo folder. To begin a fresh walkthrough, close the server and unpack the original ZIP into a new folder. Keep the previous directory if you need its records.

## Implementation

The React interface and the server share the same design across demos. The server checks each request and returns only the signed-in role's data. A stale write asks the user to refresh. Management can issue or replace an employee code and archive an employee. Codes held by archived accounts stop working. New assignments follow the property and role. The manager can edit local procedures and exercises. The shared sample curriculum lives in core/content.mjs.

This is a demonstration for one operator. Before any rollout, plan individual hotel accounts, recovery and revocation, secure hosting, tested backups, data retention, staff privacy, audit controls, an independent security review and supervisor approval of every procedure. A pilot needs a separate, approved environment free of example metrics.
