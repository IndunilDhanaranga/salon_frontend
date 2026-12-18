# WhatsApp appointment booking

## Each salon connects its own number

Use Meta Embedded Signup so each salon owner authorizes their own WhatsApp Business Account and selects or registers the phone number customers will message. A phone number typed into the salon portal alone cannot authorize messaging or webhooks.

For salons that are separate businesses, Meta requires the app to complete Tech Provider verification for `whatsapp_business_management`, and the needed WhatsApp permissions still require Advanced Access. Without those approvals, only app-role users can grant the restricted permissions.

Set these values in the Laravel backend `.env` (never in the frontend environment):

```env
WHATSAPP_MODE=embedded_signup
APP_URL=https://salon-api.wasmer.app
WHATSAPP_APP_ID=2069766943740525
WHATSAPP_CONFIG_ID=<Facebook-Login-for-Business-v4-configuration-id>
WHATSAPP_APP_SECRET=<Meta-app-secret>
WHATSAPP_WEBHOOK_VERIFY_TOKEN=<long-random-value>
WHATSAPP_GRAPH_API_VERSION=v27.0
```

In the Meta app, add the HTTPS salon portal domain to Facebook Login for Business allowed domains and valid OAuth redirect URI settings. Set the WhatsApp webhook callback to `https://salon-api.wasmer.app/api/v1/webhooks/whatsapp`, use the same verify token, and subscribe to `messages` and `account_update` fields. The backend subscribes the app to each salon's account during signup.

Deploy the backend and run:

```bash
php artisan migrate --force
php artisan optimize:clear
php artisan config:cache
php artisan route:list --path=whatsapp-booking
php artisan route:list --path=webhooks/whatsapp
```

## Salon owner setup

Open **WhatsApp bookings**, enter the business phone number in international format (for example, `+94771234567`), and choose Cloud API onboarding or eligible WhatsApp Business app Coexistence. Continue into Meta to create or select the WhatsApp Business Account, select/register that same number, and verify ownership. The portal sends the temporary signup code and IDs to Laravel. Laravel exchanges the code, confirms the Meta-authorized number matches the one entered, subscribes the Salon app to that account's webhooks, and stores the token encrypted. The app secret and resulting token never go to the browser.

Meta decides number eligibility. A personal WhatsApp number cannot be connected just by entering it; the owner must first use a supported Business Platform onboarding route. Coexistence is available only through Meta's approved onboarding route for WhatsApp Business app users. Standard Cloud API numbers may require the owner to provide a six-digit registration PIN.

Once connected, set booking duration and salon opening/closing times, then enable bookings. Incoming customer chats use the existing guided English/Sinhala service, branch, date, time, and team selection flow; appointments are created only after customer confirmation and the backend rechecks staff availability.

Disconnecting disables bookings and removes the saved token from this salon. It does not revoke the salon's grant in Meta or remove the Salon app's account-wide webhook subscription; complete any required account offboarding in Meta. The app does not unsubscribe shared accounts that could be used by another salon.

The initial booking flow uses text replies and number choices, not AI interpretation of free-form requests. See Meta's [Embedded Signup overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/), [v4 implementation](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-4/), [Tech Provider onboarding](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-customers-as-a-tech-provider/), and [WhatsApp Business app Coexistence](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/).

## Optional single-number setup

`WHATSAPP_MODE=single` is only for one WABA owned by the app operator. It cannot onboard a different number for every salon. It avoids Embedded Signup but requires the operator to set a WABA ID, phone number ID, server-side token, and one workspace slug in Laravel `.env`. Use `WHATSAPP_MODE=embedded_signup` for the per-salon flow above.
