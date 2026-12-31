# BUG-001: Cart quantity can be updated above available stock; checkout then fails

| Field | Value |
| --- | --- |
| Severity | Major (blocks checkout for the affected cart; no data loss) |
| Priority | High (affects the revenue path; customer sees a confusing error) |
| Component | Cart API, `PATCH /api/cart/items/:productId` |
| Found by | Automated API test `cart.api.spec.ts › updating quantity above stock is rejected` and the matching web test |
| Environment | Hive Shop `main`, Node 20, local and CI (GitHub Actions, ubuntu-latest) |
| Status | Open. The demo app keeps this defect on purpose so the suites show how a known bug is tracked. |

## Summary
Adding an item to the cart checks stock, but changing the quantity of an item already in the cart does not.
A shopper can set a quantity far above stock, see a cart total for goods that do not exist, and only learns
at checkout that the order cannot be placed.

## Steps to reproduce
1. Reset the demo data: `POST /api/test/reset`.
2. Sign in as `shopper@example.com` and keep the token.
3. Add one "Raw Honeycomb 250g" (`p-102`, stock 5): `POST /api/cart/items {"productId":"p-102","quantity":1}` → `201`.
4. Change the quantity to 50: `PATCH /api/cart/items/p-102 {"quantity":50}`.
5. Place the order: `POST /api/orders` with valid shipping details.

```bash
BASE=http://localhost:3000
TOKEN=$(curl -s -X POST $BASE/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"shopper@example.com","password":"Passw0rd!"}' | jq -r .token)
curl -s -X POST $BASE/api/cart/items -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"productId":"p-102","quantity":1}'
curl -s -X PATCH $BASE/api/cart/items/p-102 -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"quantity":50}'
```

## Expected result
Step 4 returns `409 INSUFFICIENT_STOCK` with `available: 5`, the same as `POST /api/cart/items` does for
`{"quantity":6}`, and the cart keeps quantity 1. In the UI, a toast says "Only 5 left in stock."

## Actual result
Step 4 returns `200` and the cart now holds 50 units:

```json
{"items":[{"productId":"p-102","name":"Raw Honeycomb 250g","unitPriceCents":2200,"quantity":50,"lineTotalCents":110000}],
 "subtotalCents":110000,"shippingCents":0,"totalCents":110000}
```

Step 5 then fails with `409 OUT_OF_STOCK` ("An item in the cart is no longer available in that quantity."),
which does not tell the shopper how many they can buy. Shipping also shows as free because the inflated
subtotal crosses the $50.00 threshold.

## Impact
- Shoppers can build a cart they cannot buy and hit a dead end at checkout.
- Totals and the free-shipping banner are wrong while the cart is over stock.
- Stock is still protected: the order is refused, so no overselling happens.

## Evidence
- Failing assertions (run with `test.fail()` so CI stays green while the bug is open):
  `tests/api/cart.api.spec.ts`, `tests/web/checkout.spec.ts`.
- Playwright trace and screenshot are attached to the CI run artifacts when the test is run without `test.fail()`.

## Suggested fix
Apply the same stock check in the `PATCH` handler as in `POST /api/cart/items`, and return the same error contract
(`409`, `INSUFFICIENT_STOCK`, `available`). Then remove `test.fail()` from both tests so they guard against a regression.
