# Opervia

A workforce training and readiness preview for independent hotel operators. The application has one shared workspace with two role views: **Owner / Manager** and **Employee**. It does not replace a property management system.

## Run the preview
Open `index.html` in a modern browser. No installation, API key, or internet connection is required for the application itself. It starts with four property placeholders: Motel 6, Super 8, Unknown hotel 3 and Unknown hotel 4. The sample employee aliases, training history and questions are fictional. HotelKey and SynXis labels are unconfirmed; change the PMS in Properties after asking the owner.

## Walkthrough
1. In Management Overview, review training progress, sign-off and open support questions.
2. Add or edit a property. Add a fictional employee and assign their role.
3. Switch to Employee using the top selector. Select the trainee, take a knowledge check, deliberately make a mistake, then retry.
4. Open Practice Lab. Complete an original simulated reservation/room/checkout or housekeeping workflow. No live hotel records are accessed.
5. Send a question to the manager. Switch back and reply in Support Inbox.
6. In Procedure Library, create or review a property procedure. In Training Library, create a custom lesson by property and role.
7. In Team, review a trainee, assign supervised work, verify observations and record sign-off only when justified.
8. In Pilot Results, enter actual anonymous observations, compare conditions, export CSV and adjust explicitly hypothetical cost inputs.

## Deployment
To publish the **sample-only preview** with GitHub Pages, put index.html in the repo root, then enable Pages from the main branch and root directory. Do not put private business information in the repository. GitHub Pages serves the HTML; it does not provide a shared database or access control.

## Important limits
- Browser localStorage; records do not sync across users or devices. Demo role switching is not authentication.
- HotelKey/SynXis labels indicate potential existing systems only. Training simulations are original and not branded or exact vendor replicas. No vendor integration, affiliation, reservation access, payment handling, or API credentials.
- Rule-based adaptive practice and keyword procedure search, not a generative AI model.
- Generic sample lessons require authorized owner review. A quiz score is not a certification.
- Do not enter real employee or guest information in the public/local demonstration.
- Before a real pilot with personal or operational records: implement secure individual authentication, server-side role and property isolation, secure shared persistence, encryption, backup/restore, audit retention, authorization testing, and owner-approved content. Add vendor integrations only with written authorization and only if necessary.
- Training performance and business impact are not validated. Pilot observations are initialized empty.

## Test
Run `node test-preview.cjs` for logic and generated HTML smoke tests using a mocked DOM. This test does not replace browser compatibility, usability, accessibility, security, or production testing.
