# Partner API v1 (merch)

For the clothing partner that produces, packs, invoices and charges for "Izazovi avanturu" merch.
Our site is only the storefront and order intake; you are the seller. This API lets your own system (ERP, warehouse app, spreadsheet script) read new orders, update their status and keep stock in sync. Everything here is also available by hand in the partner console at `/partner`.

> **Kratko na srpskom:** API ključ praviš u konzoli (`/partner` → API ključevi), prikazuje se samo jednom. Sa njim čitaš porudžbine (`GET /orders?status=new`), menjaš status, broj pošiljke i link za plaćanje (`PATCH /orders/{id}`) i usklađuješ zalihe (`PUT /products`). Nova i otkazana porudžbina stižu i kao webhook sa HMAC potpisom (URL i tajna u Podešavanjima). Svaka promena statusa šalje mejl kupcu (ako je ostavio email). Ograničenje: 120 zahteva u minuti po ključu. Iznosi su u parama (1/100 dinara): `249000` = 2.490 RSD.

## Base URL and authentication
```
https://<site>/api/partner/v1
Authorization: Bearer iap_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```
- Create a key in the console: **Partner → API ključevi → Novi ključ**. The full key is shown **once**; we store only its SHA-256 hash. Revoke a key there at any time (takes effect immediately).
- Missing, wrong or revoked key → `401 {"error":"invalid_api_key"}`.
- Rate limits: 120 requests/min per key (`X-RateLimit-Limit`, `X-RateLimit-Remaining`), 300/min per IP; 20 bad keys per 10 min from one IP → `429 {"error":"rate_limited"}` with `Retry-After` (seconds).
- Every call is logged (key prefix, method, path, status, time, hashed IP) and visible in the console.

## Money, statuses, payment
- Amounts are integers in **para** (1/100 RSD): `totalCents: 543000` = 5.430,00 RSD. Currency is always `RSD`.
- `paymentMethod`: `cod` (cash on delivery, you fiscalize), `partner_link` (you send your own card/IPS payment link via `paymentLink`), `bank_ips` (buyer pays to your bank account; reference = order number).
- `status` and allowed transitions:

| From | To |
|---|---|
| `new` | `confirmed`, `awaiting_payment`, `in_production`, `shipped`, `cancelled` |
| `confirmed` | `awaiting_payment`, `in_production`, `shipped`, `cancelled` |
| `awaiting_payment` | `confirmed`, `in_production`, `shipped`, `cancelled` |
| `in_production` | `shipped`, `cancelled` |
| `shipped` | `delivered`, `returned` |
| `delivered` | `returned` |
| `cancelled`, `returned` | (final) |

`shipped` requires `trackingNumber` (courier defaults to the one in your settings). `cancelled` puts stock back automatically; `returned` does not (inspect the item first, then raise stock with `PUT /products`). Each status change and each new payment link emails the buyer (when they left an email).

## Endpoints

### List orders
`GET /orders?status=new&since=2026-12-01T00:00:00Z&limit=100`
- `status` optional, one of the statuses above; `since` optional ISO time: only orders **changed** after it (use the newest `updatedAt` you saw as the next `since`); `limit` 1–500, default 100. Newest first.
```bash
curl -s "https://<site>/api/partner/v1/orders?status=new" \
  -H "Authorization: Bearer $IA_KEY"
```
```json
{ "orders": [ {
  "id": "5d3c…", "number": "M-1001", "status": "new",
  "customer": { "name": "Ana Anić", "phone": "+381 64 123 4567", "email": "ana@primer.rs",
                "address": "Bulevar oslobođenja 1", "city": "Novi Sad", "postalCode": "21000", "note": null },
  "items": [ { "sku": "MAJICA-PLANINE-CRNA-M", "productName": "Majica Planine", "colorLabel": "Crna", "size": "M",
               "unitPriceCents": 249000, "quantity": 2, "lineTotalCents": 498000, "madeToOrder": false, "…": "…" } ],
  "subtotalCents": 498000, "deliveryCents": 45000, "totalCents": 543000, "currency": "RSD",
  "paymentMethod": "cod", "paymentLink": null, "trackingNumber": null, "courier": null,
  "events": [ { "status": "new", "actor": "buyer", "note": null, "createdAt": "2026-12-05T10:00:00.000Z" } ],
  "createdAt": "2026-12-05T10:00:00.000Z", "updatedAt": "2026-12-05T10:00:00.000Z"
} ] }
```

### Get one order
`GET /orders/{id}` → the order object above. `404 {"error":"not_found"}`.

### Update an order
`PATCH /orders/{id}` with any of `status`, `trackingNumber`, `courier`, `paymentLink` (`https://` only), `note` (internal, buyer never sees it).
```bash
# confirm
curl -s -X PATCH "https://<site>/api/partner/v1/orders/$ID" \
  -H "Authorization: Bearer $IA_KEY" -H "Content-Type: application/json" \
  -d '{"status":"confirmed"}'

# shipped with tracking
curl -s -X PATCH "https://<site>/api/partner/v1/orders/$ID" \
  -H "Authorization: Bearer $IA_KEY" -H "Content-Type: application/json" \
  -d '{"status":"shipped","trackingNumber":"PE123456789RS","courier":"Post Express"}'

# send your payment link (card / IPS)
curl -s -X PATCH "https://<site>/api/partner/v1/orders/$ID" \
  -H "Authorization: Bearer $IA_KEY" -H "Content-Type: application/json" \
  -d '{"status":"awaiting_payment","paymentLink":"https://pay.your-bank.rs/abc"}'
```
Errors: `409 {"error":"invalid_transition"}`, `400 {"error":"tracking_required"}`, `400 {"error":"invalid_body","issues":[…]}`.

### Products and stock
`GET /products` → `{ "products": [ … ] }` (including hidden ones), each with `variants[]` (`id`, `sku`, `color`, `size`, `stock`, `madeToOrder`, `priceCents`, `active`).

`PUT /products` partially updates many products at once. Match a product by `id` or `slug` and a variant by `id` or `sku`:
```bash
curl -s -X PUT "https://<site>/api/partner/v1/products" \
  -H "Authorization: Bearer $IA_KEY" -H "Content-Type: application/json" \
  -d '{"products":[
        {"slug":"majica-planine","variants":[{"sku":"MAJICA-PLANINE-CRNA-S","stock":25},
                                             {"sku":"MAJICA-PLANINE-BELA-XXL","madeToOrder":true}]},
        {"slug":"marama-vetar","active":false}
      ]}'
```
Allowed fields: product `active`, `priceCents`; variant `stock` (≥ 0), `madeToOrder`, `priceCents` (or `null` = product price), `active`. Names, photos and size charts are edited in the console.

## Webhooks
Set the URL in **Podešavanja → Webhook** and click "Nova tajna" (the secret `whsec_…` is shown once). We send `POST` with JSON:
```json
{ "id": "delivery-uuid", "type": "order.created", "createdAt": "2026-12-05T10:00:01.000Z", "data": { "order": { "…": "full order as in GET /orders/{id}" } } }
```
Events: `order.created`, `order.cancelled`. Headers: `X-IA-Event`, `X-IA-Delivery` (unique id, use it to de-duplicate), `X-IA-Signature: t=<unix seconds>,v1=<hex>`.
Verify: `v1 == HMAC_SHA256(secret, "<t>.<raw body>")` (constant-time compare) and reject if `t` is older than 5 minutes. One attempt with a 5 s timeout, so reply `2xx` fast and also poll `GET /orders?since=` as a safety net.
```js
import { createHmac, timingSafeEqual } from "node:crypto";
function verify(secret, rawBody, header) {
  const { t, v1 } = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest();
  const given = Buffer.from(v1, "hex");
  return given.length === expected.length && timingSafeEqual(expected, given);
}
```

## Telegram (optional)
In **Podešavanja → Obaveštenja** enter a bot token (from @BotFather) and the chat id of your group; every new order is posted there as a short message with a link to the console.

## Srpski: sažetak
| Šta | Kako |
|---|---|
| Ključ | Konzola → API ključevi → Novi ključ (prikaz jednom). Zaglavlje `Authorization: Bearer iap_…`. |
| Nove porudžbine | `GET /api/partner/v1/orders?status=new` ili webhook `order.created`. |
| Potvrda / izrada / slanje | `PATCH /orders/{id}` sa `status`; za `shipped` obavezan `trackingNumber`. |
| Link za plaćanje | `PATCH` sa `paymentLink` (https); kupac ga dobija mejlom i vidi na stranici porudžbine. |
| Zalihe | `PUT /api/partner/v1/products` po `slug` + `sku`. |
| Otkazivanje | `PATCH` sa `status: "cancelled"` vraća zalihe; webhook `order.cancelled`. |
| Ograničenja | 120 zahteva/min po ključu; 429 + `Retry-After`. |
