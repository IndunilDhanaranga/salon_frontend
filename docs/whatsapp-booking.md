# WhatsApp appointment booking

## Shared platform WhatsApp number

This mode connects one Cloud API number owned by IDKSolution. Salons do not connect their own Meta accounts. Each salon enables bookings in **WhatsApp bookings** and gets a unique Shop Code, a click-to-chat link, and QR downloads. Customers open the link, send the code, and continue the guided English/Sinhala booking flow. The webhook routes each customer to the selected salon; a new Shop Code switches salons and clears any unfinished draft.

Set these values in the Laravel backend `.env`, never in the frontend:

```env
WHATSAPP_MODE=shared
APP_URL=https://salon-api.wasmer.app
WHATSAPP_APP_ID=<IDKSolution-Meta-app-id>
WHATSAPP_APP_SECRET=<Meta-app-secret>
WHATSAPP_WABA_ID=<IDKSolution-shared-WABA-ID>
WHATSAPP_PHONE_NUMBER_ID=<shared-Cloud-API-phone-number-ID>
WHATSAPP_SHARED_NUMBER=947XXXXXXXX
WHATSAPP_ACCESS_TOKEN=<server-side-system-user-token>
WHATSAPP_WEBHOOK_VERIFY_TOKEN=<long-random-value>
WHATSAPP_GRAPH_API_VERSION=v27.0
```

`WHATSAPP_SHARED_NUMBER` is digits only, including the country code and without a plus sign. The backend validates that it matches the phone number ID in the configured WABA. Keep `APP_KEY` unchanged; rotating it can make previously encrypted credentials unreadable.

In the Meta app, configure the webhook callback as `https://salon-api.wasmer.app/api/v1/webhooks/whatsapp`, use the same verify token, and subscribe the app to the `messages` field. When a salon enables bookings, Laravel verifies the shared number, subscribes the app to the WABA, and confirms that Meta lists the app subscription.

Run the deployment migration and refresh Laravel configuration:

```bash
php artisan migrate --force
php artisan optimize:clear
php artisan config:cache
```

### Customer flow

The salon shares its unique Shop Code or link/QR with customers. The link opens WhatsApp with the Shop Code prefilled; the customer still presses Send. The first code selects the salon and starts the language/service/branch/date/time/team/confirmation flow. Later generic messages ask whether to book with the last salon again. A new Shop Code switches the active salon and resets the previous draft. The central history table stores each `selected` or `switched` event, and salon administrators can see recent interactions in the portal.

Shop codes and the shared number are public booking details. QR images are currently rendered by QRServer; the QR payload contains only the public click-to-chat link.

## Per-salon Meta onboarding (optional alternative)

`WHATSAPP_MODE=embedded_signup` connects a separate number for each salon through Meta Embedded Signup. This requires the corresponding Meta app configuration and appropriate access for onboarding other businesses. See Meta's [Embedded Signup overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/) and [Tech Provider requirements](https://developers.facebook.com/docs/development/release/tech-providers/).

## One operator-owned number (legacy alternative)

`WHATSAPP_MODE=single` connects one operator-owned number to exactly one configured salon workspace. Use `WHATSAPP_MODE=shared` for the multi-salon Shop Code router above.
