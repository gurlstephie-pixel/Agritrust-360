# AgriTrust 360 - Data Flow Design

This repo is primarily a Vite + React frontend (`src/`) backed by Supabase (Auth + Postgres + Realtime).
Escrow is implemented as "pure Supabase escrow" (no external payment gateway) and there is also a legacy PayU redirect flow used by a couple payment screens.

## System Data-Flow (Mermaid)

```mermaid
flowchart TB
  %% Actors
  Farmer([Farmer])
  Trader([Trader])
  logistics([logistics])

  %% Frontend
  subgraph FE[React Frontend (Vite)]
    AuthCtx[AuthProvider / useAuth\nsrc/context/AuthContext.jsx\nsrc/hooks/useAuth.js]
    NotifyCtx[NotificationProvider / useNotification\nsrc/context/NotificationContext.jsx]

    FarmerUI[Farmer UI\nAddListing / MyListings / BidsReceived / FarmerPayments]
    TraderUI[Trader UI\nBrowseCrops / TraderBids / TraderOrders / TraderPayments]
    logisticsUI[logistics UI\nAssignedTasks / EscrowDashboard / logisticsPayments]

    EscrowPayBtn[EscrowPayButton\nsrc/components/escrow/EscrowPayButton.jsx]

    ListingSvc[listingService\nsrc/services/listingService.js]
    BidSvc[bidService\nsrc/services/bidService.js]
    TxnSvc[transactionService\nsrc/services/transactionService.js]
    EscrowSvc[escrowService\nsrc/services/escrowService.js]
    NotifSvc[notificationService\nsrc/services/notificationService.js]

    PayUPages[PayU Pages\nBidPayment / TraderPayments]
  end

  %% Core backend (Supabase)
  subgraph SB[Supabase (Auth + Postgres + Realtime)]
    SBAuth[Supabase Auth]
    TProfiles[(profiles)]
    TListings[(listings)]
    TBids[(bids)]
    TTxns[(transactions)]
    TEscEvents[(escrow_events)]
    TTimeline[(timeline_events)]
    TNotifs[(notifications)]
    Realtime[Realtime channels\npostgres_changes]
  end

  %% Optional/legacy payment backend
  subgraph PayU[Legacy PayU Redirect Path]
    PayUServer[Express paymentServer\nserver/paymentServer.js\nPOST :5000/create-payment]
    PayUGW[PayU Gateway (test)]
    PayUCallbacks[Frontend callback routes\n/payment-success\n/payment-failure]
  end

  %% Auth flows
  Farmer --> FarmerUI
  Trader --> TraderUI
  logistics --> logisticsUI

  FarmerUI --> AuthCtx
  TraderUI --> AuthCtx
  logisticsUI --> AuthCtx

  AuthCtx --> SBAuth
  AuthCtx --> TProfiles

  %% Listings
  FarmerUI --> ListingSvc
  ListingSvc --> TListings
  AuthCtx -->|loads active/bidding| TListings

  %% Bids
  TraderUI -->|place bid| TBids
  BidSvc --> TBids
  BidSvc --> Realtime
  FarmerUI -->|fetch received bids\n(join listings)| TBids
  FarmerUI --> TListings

  %% Accepting bid -> transaction creation (current implementation)
  FarmerUI -->|accept bid| TBids
  FarmerUI -->|insert| TTxns

  %% Escrow: hold -> release/refund
  TraderUI -->|orders list| EscrowSvc
  EscrowSvc --> TTxns

  TraderUI --> EscrowPayBtn
  EscrowPayBtn -->|holdInEscrow()| EscrowSvc
  EscrowSvc -->|update escrow_status=payment_held\nset splits + ref| TTxns
  EscrowSvc -->|audit| TEscEvents

  logisticsUI -->|load assigned escrow| EscrowSvc
  logisticsUI -->|approve -> releaseFunds()| EscrowSvc
  EscrowSvc -->|update escrow_status=released| TTxns
  EscrowSvc -->|audit| TEscEvents

  logisticsUI -->|reject -> rejectAndRefund()| EscrowSvc
  EscrowSvc -->|update escrow_status=refunded| TTxns
  EscrowSvc -->|audit| TEscEvents

  %% Payments views
  FarmerUI -->|payments view| EscrowSvc
  logisticsUI -->|commission view| EscrowSvc

  %% Notifications (optional)
  NotifSvc --> TNotifs
  NotifyCtx -->|UI toasts (client only)| FE

  %% Legacy PayU redirect flow
  TraderUI --> PayUPages
  PayUPages -->|POST create-payment| PayUServer
  PayUServer -->|returns hash + fields| PayUPages
  PayUPages -->|auto-submit HTML form| PayUGW
  PayUGW --> PayUCallbacks

  %% Notes: code present but unused in current UI
  UnusedAPI[src/lib/api.js\n(Express :4000, Stripe Connect, escrow endpoints)\nNot imported anywhere]
  UnusedHook[src/hooks/useEscrow.js\n(stale imports; not used)]
  FE -.-> UnusedAPI
  FE -.-> UnusedHook
```

## Key State Transitions (Escrow)

- `transactions.escrow_status`: `pending` -> `payment_held` -> `released` or `refunded`
- `transactions.status` (used inconsistently across screens): `pending` / `bid_won` / `logistics_assigned` / `settled` etc.
- `escrow_events`: append-only audit trail for `payment_held`, `funds_released`, `payment_refunded`

