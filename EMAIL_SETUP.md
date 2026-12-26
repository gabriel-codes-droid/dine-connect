# Email setup

Firebase already sends the password reset, sign-up confirmation and email change links. The `mailer/` folder sends the rest:

| Email | To |
| --- | --- |
| Password was changed | The account holder |
| Order received, confirmed, on its way, delivered, cancelled | Customer |
| New order, order cancelled | Restaurant owner |
| Booking received, confirmed, cancelled | Customer |
| New booking request, booking cancelled | Restaurant owner |

GitHub Actions runs it about every 5 minutes, sometimes later when GitHub is busy. It is free for a public repository.

## Turn it on

1. Use a Gmail account for DineConnect. A new one is best, because people will see its address. Turn on **2-Step Verification** at https://myaccount.google.com/security.
2. Create an app password at https://myaccount.google.com/apppasswords. Google shows 16 letters.
3. In the GitHub repository, open **Settings > Secrets and variables > Actions > New repository secret** and add:
   - `MAIL_USER`: the Gmail address
   - `MAIL_PASSWORD`: the 16 letters, without spaces
4. Open **Actions > Send emails > Run workflow**. A green tick means it works. The first run only marks the starting point, so nobody is emailed about the past.

Never put the password in a file or a chat.

## If the run fails

- **Check access to accounts and database** failed: in Google Cloud under **IAM**, give the GitHub service account the roles **Firebase Authentication Admin** and **Cloud Datastore User**.
- **Send emails** failed with `EAUTH`: the address or app password is wrong.

## Good to know

- Gmail allows about 500 emails a day. The mailer sends at most 60 per run and keeps the rest for the next one.
- GitHub pauses scheduled runs after 60 days without a push. Press **Enable workflow** on the Actions page to restart them.
- To stop all these emails, delete either secret.

## Using Resend later

Once you own a domain and have verified it in Resend, set `MAIL_USER` to `resend` and `MAIL_PASSWORD` to the Resend key. Then add `MAIL_HOST: smtp.resend.com` and `MAIL_FROM: hello@yourdomain` under `env` in the **Send emails** step of `.github/workflows/mailer.yml`.
