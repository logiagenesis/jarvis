# Jarvis setup

## A. Fuel: the Claude API key (Dennis, with Rory's Claude login)

A Claude chat subscription on its own does not give a custom app access to Claude. The API is billed separately.
BUT Max, Ultra and Team plans include monthly API credits (Max $100, Ultra $200 per month; Pro gets none).
Source: https://support.claude.com/en/articles/17154008

1. Log in to https://claude.ai with Rory's account.
2. Settings > Billing > "API credits" section > Link organization. (Only shows on Max/Ultra/Team. If it's not there, his plan is Pro: add pay-as-you-go credit at https://platform.claude.com/settings/billing instead.)
3. Go to https://platform.claude.com > API keys > Create key. Name it "Jarvis". Copy it.
4. On Rory's PC open Jarvis > gear icon > paste the key > SAVE.

Expected cost on Sonnet 5.5 ($2 in / $10 out per million tokens): about $0.06 per morning briefing, about $0.60 for a full day including 30 back-and-forth questions, about $13 for a 22-day work month. Opus 5.5 is double. Comfortably inside the Max monthly credit.

Security note: the key lives only in that browser on that PC. Anyone with access to that Windows login could copy it. Phase 2 moves the key to a small proxy on the Logi-Ink cPanel server.

## B. Microsoft 365 mail + calendar (Dennis, as Urbanac M365 admin)

Only works once Rory's mailbox is on Microsoft 365.

1. Go to https://entra.microsoft.com and sign in as the Urbanac global admin.
2. Left menu: Entra ID > App registrations > + New registration. (Older menu layout: Identity > Applications > App registrations.)
3. Name: `Jarvis`. Supported account types: "Accounts in this organizational directory only".
4. Redirect URI: platform **Single-page application (SPA)**, URI: `https://logiagenesis.github.io/jarvis/` (exact, with the trailing slash). Click Register.
5. On the Overview page copy **Application (client) ID**.
6. Left menu: API permissions > + Add a permission > Microsoft Graph > Delegated permissions > tick `Mail.Read`, `Calendars.Read` (User.Read is already there by default) > Add permissions > **Grant admin consent for Urbanac** > Yes.
7. On Rory's PC: Jarvis > gear icon > paste the client ID, Tenant = `urbanac.co.za` > Connect Microsoft 365 > sign in as Rory.

Microsoft limits sign-in for this kind of app to 24 hours, so Rory clicks "Connect Microsoft 365" once each morning (one click if already signed in to Office in that browser).

## C. One-time setup on Rory's PC (Dennis does this, Google Chrome)

1. Open Google Chrome. Go to https://logiagenesis.github.io/jarvis/
2. Top right three dots > Cast, save, and share > Install page as app... > Install. A Jarvis icon appears on the desktop and taskbar.
3. Make it open by itself when Windows starts: in Chrome go to chrome://apps > right-click Jarvis > Start app when you sign in.
4. In the Jarvis window: gear icon > paste the Claude API key, the Microsoft client ID, tenant urbanac.co.za, and his sites (one per line: Site name | Foreman | Phone) > SAVE.
5. Click Connect Microsoft 365 > sign in as Rory > tick "Stay signed in" > Yes.
6. Click the orb / ENGAGE. When Chrome asks to use the microphone, click Allow. Chrome remembers this.

## D. Rory's morning (what he actually does)

1. Switch on the PC. Jarvis opens by itself.
2. Click once (Chrome only allows sound after one click).
3. Jarvis greets him and runs the morning briefing. He talks.

Microsoft sign-in refreshes itself in the background each day as long as he stays signed in to Microsoft in Chrome. He only signs in again if Microsoft forces it (password change, security policy).
