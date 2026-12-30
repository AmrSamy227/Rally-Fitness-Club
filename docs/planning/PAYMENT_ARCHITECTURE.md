# RALLY Fitness Club — Payment Architecture (Egypt Market)

> **Locked Decision D5:** Ship **`MOCK_SANDBOX`**, **`MANUAL_TRANSFER`**, and **`RECEPTION_POS`** first. Prepare a clean provider-independent interface for **Paymob** and **Kashier** without implementing live gateway integrations during demo phases.  
> **Locked Correction D:** Replace polymorphic `(reference_entity_type, reference_entity_id)` UUID pairs with **Exclusive-Arc Foreign Keys** on `payment_transactions` (zero circular dependencies in Prisma).  
> **Locked Correction A:** Unify guest checkout with `PROVISIONAL` vs `VERIFIED` identity states and anti-account-takeover checks.

---

## 1. Payment Provider Options Evaluated for Egypt

> **Important Caveat:** Ordinary Stripe merchant onboarding is not currently supported for businesses domiciled in Egypt. Furthermore, **do not assume any payment method (cards, wallets, InstaPay) is live just because a gateway advertises it generally** — actual method availability depends on merchant approval, KYC, and enabled features on the club's specific account.

| Provider / Method | Initial Phase Status | Typical Methods (When Enabled) | Notes |
| :--- | :--- | :--- | :--- |
| **`MOCK_SANDBOX`** | **Active (Default Demo)** | Simulated Success / Failure / Pending / Cancel | Zero real money; badged `DEMO SANDBOX` everywhere |
| **`MANUAL_TRANSFER`** | **Active (Offline)** | InstaPay / Bank Transfer receipt proof | Stored in private Supabase Storage; stays `PENDING_VERIFICATION` until Finance approves |
| **`RECEPTION_POS`** | **Active (In-Club)** | Cash / Front-desk card terminal | Recorded atomically by authorized staff (`pos:sell` or reception checkout) |
| **`PAYMOB`** | Prepared Stub (Post-Demo) | Visa/Mastercard/Meeza, Mobile Wallets | Requires commercial registration & merchant approval |
| **`KASHIER`** | Prepared Stub (Post-Demo) | Cards, Mobile Wallets, InstaPay (if enabled) | Requires commercial registration & merchant approval |

---

## 2. Exclusive-Arc Relational Integrity (Correction D)

Every `payment_transactions` row links to **exactly one** purchased entity using real PostgreSQL Foreign Keys (no polymorphic UUID pair and no circular `source_payment_id`/`payment_id` columns on `subscriptions`, `member_pt_packages`, or `orders`):

```sql
payment_transactions:
  purpose             payment_purpose NOT NULL  -- MEMBERSHIP | PT_PACKAGE | STORE_ORDER | POS_SALE | ADDON
  subscription_id     uuid NULL REFERENCES subscriptions(id)
  pt_package_id       uuid NULL REFERENCES member_pt_packages(id)
  order_id            uuid NULL REFERENCES orders(id)
  addon_purchase_id   uuid NULL REFERENCES member_addons(id)

  CONSTRAINT chk_payment_exclusive_arc CHECK (
    ((subscription_id IS NOT NULL)::int +
     (pt_package_id IS NOT NULL)::int +
     (order_id IS NOT NULL)::int +
     (addon_purchase_id IS NOT NULL)::int) = 1
    AND (
      (purpose = 'MEMBERSHIP' AND subscription_id IS NOT NULL) OR
      (purpose = 'PT_PACKAGE' AND pt_package_id IS NOT NULL) OR
      (purpose IN ('STORE_ORDER', 'POS_SALE') AND order_id IS NOT NULL) OR
      (purpose = 'ADDON' AND addon_purchase_id IS NOT NULL)
    )
  )
```

Benefits:
- Database enforces integrity (no orphaned payments pointing at deleted/wrong entities).
- Supports multiple payment attempts, partial refunds, and retries cleanly on the same subscription/order.
- Zero circular FK graphs in Prisma.

---

## 3. Provider-Independent Adapter Interface

```ts
export type PaymentPurpose = 'MEMBERSHIP' | 'PT_PACKAGE' | 'STORE_ORDER' | 'POS_SALE' | 'ADDON'

export interface CreateCheckoutInput {
  paymentId: string
  reference: string
  amountEgp: string // exact decimal string, e.g. "1400.00"
  currency: 'EGP'
  customer: { name: string; email?: string; phone?: string }
  description: string
  returnUrl: string
  callbackUrl: string
  metadata: Record<string, string>
}

export interface WebhookVerificationResult {
  valid: boolean
  providerEventId: string
  paymentReference: string
  status: 'SUCCEEDED' | 'FAILED' | 'PENDING' | 'CANCELLED'
  rawPayload: unknown
}

export interface PaymentProvider {
  readonly key: 'MOCK_SANDBOX' | 'PAYMOB' | 'KASHIER'
  createCheckout(input: CreateCheckoutInput): Promise<{ checkoutId: string; checkoutUrl: string }>
  verifyWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): Promise<WebhookVerificationResult>
  getPaymentStatus(providerCheckoutId: string): Promise<'SUCCEEDED' | 'FAILED' | 'PENDING' | 'CANCELLED'>
  refund(paymentId: string, amountEgp: string, reason: string): Promise<{ providerRefundId: string; status: 'SUCCEEDED' | 'FAILED' }>
}
```

---

## 4. Checkout, Guest Protection & Activation Lifecycle

```mermaid
sequenceDiagram
  participant C as Guest or Member
  participant API as PaymentsService
  participant DB as PostgreSQL
  participant GW as Mock / Manual / Gateway

  C->>API: POST /subscriptions/checkout (or /pt/checkout, /orders/checkout)
  alt Unauthenticated guest email matches VERIFIED account
    API-->>C: 409 SIGN_IN_REQUIRED (never auto-link or leak profile!)
  else Authenticated member OR new/unlinked PROVISIONAL profile
    API->>DB: Compute authoritative price -> Create/reuse PROVISIONAL MemberProfile (if guest)
    API->>DB: Insert target entity (PENDING_PAYMENT) + PaymentTransaction (exclusive-arc FK, PENDING)
    API->>GW: createCheckout() (or upload receipt -> PENDING_VERIFICATION)
  end

  GW->>API: Signed Webhook (or Finance verifies manual transfer)
  API->>DB: Verify HMAC + UNIQUE(provider, provider_event_id)
  API->>DB: Atomic Tx: Payment=SUCCEEDED -> Fulfill target entity via exclusive-arc FK
  Note over DB: MEMBERSHIP -> ACTIVE + VisitBalance + AccessCredential + Invite Email (if unlinked)<br/>PT_PACKAGE -> ACTIVE + PtSessionLedger allocation<br/>STORE_ORDER -> Reserved -> ONLINE_SALE + Order=PAID
```

---

## 5. Non-Negotiable Financial & Security Rules

1. **Never trust frontend return redirects** (`?status=success`) to activate anything — poll `GET /payments/:id/status`.
2. **Never auto-approve uploaded screenshots**: Manual InstaPay/bank receipts live in private bucket `payment-receipts` and remain `PENDING_VERIFICATION` until Finance/Admin approves with an audited reason.
3. **Never store card numbers, CVVs, or PANs**.
4. **Raw body HMAC verification** (`express.raw`) mounted specifically on `/api/v1/payments/webhooks/:provider`.
5. **Separated revenue reporting** by `purpose` (`MEMBERSHIP` vs `PT_PACKAGE` vs `STORE_ORDER`/`POS_SALE` vs `ADDON`) and explicit `is_simulated` flag so `DEMO SANDBOX` payments are never counted as real revenue.
6. **Hard-disable mock completion** (`POST /payments/:id/mock-complete`) whenever `ALLOW_MOCK_PAYMENTS === 'false'` or `PAYMENT_PROVIDER_DEFAULT !== 'mock'`, and always reject non-`MOCK_SANDBOX` / non-simulated transactions with `403`.
7. **Access Product & Promotion Guard**: Draft/inactive or unpriced access products (`WEEKLY_PASS`, `DAILY_PASS`, `VISIT_BASED`) cannot be purchased. Promotions enforce `applicable_plan_types`, `applicable_plan_codes`, `min_purchase_egp`, and `max_discount_egp`; `BONUS_MONTHS` is blocked on non-`TIME_BASED` products.
8. **Unused-Visit Refund Cap**: Refunding a `VISIT_BASED` package defaults its maximum refundable amount to `round((visits_remaining / visits_total) * paid_amount)` unless an explicit owner override policy allows otherwise, and cumulative refunds can never exceed `payment.amount_egp`.
