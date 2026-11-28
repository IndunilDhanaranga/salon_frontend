# WhatsApp appointment booking

## Server setup

1. Run the backend migration with `php artisan migrate`.
2. Set the backend `APP_URL` to its public HTTPS origin. The callback path is `/api/v1/webhooks/whatsapp`.
3. Set these backend environment variables, then refresh Laravel's cached config in production:

   ```env
   WHATSAPP_WEBHOOK_VERIFY_TOKEN=<a-long-random-value>
   WHATSAPP_APP_SECRET=<Meta-app-secret>
   WHATSAPP_GRAPH_API_VERSION=v27.0
   ```

4. In the Meta developer app, configure the WhatsApp Business Account webhook with the callback URL shown in the salon portal, use the same verify token, and subscribe to the `messages` field.

## Connect a salon number

Open **WhatsApp bookings** in the salon portal and enter the salon's WhatsApp Business Account ID, Phone Number ID, and an access token that can send WhatsApp messages for that phone number. The access token is encrypted before it is stored. Set appointment duration and daily opening/closing times, then save and enable bookings.

Each connected salon number is mapped to its own business. Incoming chats offer a guided English or Sinhala flow for service, branch, date, time, and team member. The appointment is created only after the customer confirms; the backend rechecks the selected staff member's availability before saving.

The initial implementation uses text replies and number selections. It does not use AI to guess booking details from a free-form message. Meta's WhatsApp Cloud API and webhook setup documentation is available at [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) and [WhatsApp webhooks](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-whatsapp/).
