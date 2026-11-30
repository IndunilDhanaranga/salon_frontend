# WhatsApp appointment booking

## Meta setup

Embedded Signup requires the Salon Meta app to have a Facebook Login for Business v4 WhatsApp Embedded Signup configuration and the required Advanced Access permissions. Meta approval is required before onboarding unrelated salon businesses. For existing WhatsApp Business app numbers, configure the Business app onboarding feature and meet Meta's Tech Provider requirements. The current manual ID and token form has been replaced by Meta authorization in the salon portal.

Set the backend environment:

```env
APP_URL=https://salon-api.wasmer.app
WHATSAPP_APP_ID=2069766943740525
WHATSAPP_CONFIG_ID=<Facebook-Login-for-Business-v4-configuration-id>
WHATSAPP_APP_SECRET=<Meta-app-secret>
WHATSAPP_WEBHOOK_VERIFY_TOKEN=<long-random-value>
WHATSAPP_GRAPH_API_VERSION=v27.0
```

In the Meta app, add the HTTPS salon portal domain to Facebook Login for Business allowed domains and valid OAuth redirect URI settings. Set the WhatsApp webhook callback to `https://salon-api.wasmer.app/api/v1/webhooks/whatsapp`, use the same verify token, and subscribe to `messages` and `account_update` fields. Subscribe the app to each customer Messaging account during signup; the backend performs this step for each salon.

Deploy the backend and run:

```bash
php artisan migrate --force
php artisan optimize:clear
php artisan config:cache
php artisan route:list --path=whatsapp-booking
php artisan route:list --path=webhooks/whatsapp
```

## Salon owner setup

Open **WhatsApp bookings** and choose either Cloud API onboarding or eligible WhatsApp Business app Coexistence. The owner signs into Meta, selects and authorizes their WhatsApp assets, and verifies the phone number. The portal sends the temporary signup code and IDs to Laravel. Laravel exchanges the code, checks that the phone belongs to the authorized account, subscribes the Salon app to that account's webhooks, and stores the token encrypted. The app secret and resulting token never go to the browser.

Meta decides number eligibility. A personal WhatsApp number cannot be connected just by entering it; the owner must first use a supported Business Platform onboarding route. Coexistence is available only through Meta's approved onboarding route for WhatsApp Business app users. Standard Cloud API numbers may require the owner to provide a six-digit registration PIN.

Once connected, set booking duration and salon opening/closing times, then enable bookings. Incoming customer chats use the existing guided English/Sinhala service, branch, date, time, and team selection flow; appointments are created only after customer confirmation and the backend rechecks staff availability.

Disconnecting disables bookings and removes the saved token from this salon. It does not revoke the salon's grant in Meta or remove the Salon app's account-wide webhook subscription; complete any required account offboarding in Meta. The app does not unsubscribe shared accounts that could be used by another salon.

The initial booking flow uses text replies and number choices, not AI interpretation of free-form requests. See Meta's [Embedded Signup overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/), [v4 implementation](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-4/), [Tech Provider onboarding](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-customers-as-a-tech-provider/), and [WhatsApp Business app Coexistence](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/).
