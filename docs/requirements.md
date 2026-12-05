# Requirements

## Scope

The system serves one restaurant and is intended for personal learning and a local or private demo. The interface is in English, prices and payments are in Vietnamese đồng (VND), and business dates use Vietnam time (`Asia/Ho_Chi_Minh`). The demo uses preconfigured tables and accounts for employees and owners.

## Roles and permissions

| Role | Permissions |
| --- | --- |
| Customer | Browse the menu and submit reservation requests anonymously. |
| Employee | Approve reservations, assign tables, handle walk-ins, manage table occupancy and orders, issue bills, and record payments. |
| Owner | Edit the menu and view business reports. |

Employee and owner permissions are separate.

## Service and payment rules

- Employees approve reservation requests and assign a table for a 90-minute slot starting at the approved reservation time. Employees manage actual occupancy and assign tables to walk-ins.
- Each table can have at most one open order at a time.
- Each billed order has one bill. The issued bill is immutable.
- Each bill is settled by one full payment. An employee manually records payment by cash or bank transfer.

## Owner dashboard

| Metric | Date used |
| --- | --- |
| Billed orders | Count billed orders by bill issue date. |
| Revenue | Sum recorded full payments by payment date. |

Both reports use Vietnam business dates. A bill and its payment can contribute to different dates.

## Open decisions

- **R3** will define exact opening hours and the timing and availability rules for seating walk-ins around reservations.
- **R5** will define whether and how employees may enter payments after the payment date.

## Deferred scope

Public launch, inventory management, online payments, delivery, customer self-service beyond anonymous menu browsing and reservation requests, and management screens for tables or accounts are deferred.
