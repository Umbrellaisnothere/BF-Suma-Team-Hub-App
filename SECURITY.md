# Security notes

This app stores client names, phone numbers and health notes **only on the device**. There is no server and no account.

* Keep the GitHub repository **private**. Turn on two-factor sign-in for GitHub and Vercel.
* Never commit a backup file. `.gitignore` blocks `*backup*.json`.
* Backup files are readable by anyone who has them. Store them like client records.
* Report a problem privately to the repository owner. Do not post client data in an issue.
* Before every release run `node scripts/security-check.mjs`. GitHub runs it for you on each push.
