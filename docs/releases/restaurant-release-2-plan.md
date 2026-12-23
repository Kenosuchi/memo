# Restaurant Management System · Release 2
# Menu management and public browsing

**Draft for review · Awaiting explicit approval**

The proposed release lets an owner maintain the menu and a guest browse it without signing in. The six decisions in section 5 determine the exact behavior. Ticket acceptance criteria use the recommended options so you can review a concrete proposal.

## 1. Previous release status and readiness assessment

**Status.** You confirmed that Releases 0 and 1 are complete. The saved plans establish the expected interfaces. The repository and hosted CI results were unavailable for independent inspection. The following checks belong in the first relevant ticket’s implementation plan.

| Baseline | Expected deliverables | What to check before changing it |
|---|---|---|
| R0 · Project initialization | Angular 21 and Spring Boot 4 in one repository, MySQL 8.4, Flyway, local proxy, public readiness endpoint and two independent coverage gates | Read applicable AGENTS.md files. Identify the latest migration, current schema conventions, working build commands, coverage configuration and workflow triggers for the release branch. |
| R1 · Authentication and authorization | Staff identities, separate employee and owner permissions, server-side sessions, CSRF, session restoration, guarded workspaces and API denial tests | Inspect actual API matchers, error responses, role mapping, Angular guards, session handling and test fixtures. Confirm the anonymous status and sign-in flows before extending routes. |

**Readiness assessment.** Ready for planning. The main integration risk is the interaction between R1’s default-deny policy and the new guest read. R1 allowed protected test handlers to demonstrate role enforcement. R2 should exercise real menu controllers through that same security chain. Any gap is a finding to report during inspection. Technical debt remains unverified until that inspection.

**Roadmap alignment.** R2 supplies the current menu. R3 still owns reservations and tables. R4 will capture the dish name and price when adding an order item. R5 will issue immutable bills from order data. R6 will report billed orders and collected revenue. R7 remains the final review and demo deployment. Opening hours, walk-in duration and late payment entry can stay open until their respective releases.

## 2. Release 2 objective and business value

**Objective.** An owner can enter a category, create a dish, publish it at a VND price, change that price, and withdraw the dish. A guest can see the resulting menu on a phone or desktop without credentials.

**Business value.** The owner can keep the public menu accurate during service without editing the database or redeploying. Guests can check what is available and what it costs. The order workflow will have stable dish identifiers and an authoritative source of current prices.

**Acceptance walkthrough.** Start with an empty menu. Create “Noodles” and “Phở bò” at 65,000 VND. Publish the dish, verify it as a guest, change the price to 70,000 VND and reload. Mark it unavailable. Under the proposed rules, both the dish and its now-empty category disappear from the guest menu. Restore it and verify the same dish ID returns. An employee attempting the same edit through the API with a valid CSRF token receives 403 and leaves the public price intact.

## 3. Functional requirements and business rules

### Confirmed requirements

| ID | Requirement |
|---|---|
| F1 | Guests browse available dishes by category and see dish names, descriptions and prices without an account. |
| F2 | The owner manages categories, dishes, prices and availability. Employee permissions exclude menu administration. All roles can use the guest view. |
| F3 | The service supports one restaurant, an English interface, VND pricing, desktop and mobile browsers, and a local or private demo. The restaurant time zone is Asia/Ho_Chi_Minh. |
| F4 | Backend authorization and validation apply to every owner operation. The existing session and CSRF flow protects writes. |
| F5 | New menu edits must be compatible with the later order and billing requirement to preserve historical prices. |

### Proposed behavior and non-functional requirements

- **Visibility.** The guest response includes a dish only when its category is active and the dish is available. Empty categories are omitted. Owners see all records and can distinguish a dish’s own setting from its effective visibility.
- **Consistency.** One save changes one resource atomically. A new guest request after commit sees the updated state. A browser already displaying the menu refreshes on reload or the next visit. A failed write leaves stored values intact.
- **Money and text.** The server validates exact whole VND before persistence. Use the approved Java BigDecimal and MySQL DECIMAL approach, with zero fractional digits for saved prices. Return amounts as numbers in VND. Render menu text as plain text and preserve Unicode.
- **Usability.** Keep loading, empty and failure states distinct. At 360 px and 1280 px viewport widths the menu and owner forms remain usable without page-level horizontal scrolling. Labels and errors are accessible by keyboard. Prevent duplicate in-flight form submissions.
- **Architecture.** Add a menu feature to the Angular application and a menu domain to the Spring Boot modular monolith. Reuse existing DTO, validation, exception, security and form conventions. Keep separate public and management response shapes. Use bounded queries for the guest list so query count does not grow per dish.
- **Compatibility.** Preserve the existing public shell, readiness endpoint, login, logout, staff identities, guarded routes, and CI coverage thresholds. Reuse Angular Material and SCSS. The proposal adds no framework or external service.

### Proposed interface boundaries

These paths are working names. Match repository conventions during implementation planning while retaining the access and data boundaries below.

| Surface | Operation | Expected behavior |
|---|---|---|
| Guest page at `/menu` | Browse grouped menu | Accessible from the public shell with no login requirement. |
| Owner page at `/owner/menu` | Maintain categories and dishes | Existing session and owner guard apply to direct navigation and refresh. |
| `GET /api/menu` | Read grouped public menu | 200 with an ordered list. Empty menu returns an empty list. Include category ID and name, and dish ID, name, description and VND price. Omit internal flags, versions and hidden records. |
| `/api/owner/menu/categories` | GET collection, POST create, PUT by ID | Owner reads all categories, creates, renames, hides or restores them. Updates carry the last observed version. |
| `/api/owner/menu/dishes` | GET collection, POST create, PUT by ID | Owner reads all dishes, creates, edits, moves, prices, hides or restores them. Updates carry the last observed version. |

**Response conventions.** Propose 201 for creation and 200 with the saved resource for updates. Use 400 for invalid input, 404 for an unknown target or referenced category, and 409 for duplicate names or stale edits. Each error should identify the correct recovery action using R1’s error format. For authorization failures use the matrix in section 9.

## 4. In-scope and out-of-scope features

**In scope** are category and dish maintenance, whole-VND prices, availability changes, owner-only editing, a responsive guest menu, reliable empty and error states, Flyway migration, and focused regression tests.

**Previously deferred** are image uploads, inventory, online payment, food delivery, customer accounts, account and table configuration screens, and public deployment. Reservations, ordering, billing and analytics retain their roadmap positions.

**Proposed deferrals** are permanent deletion, custom menu ordering, free-text search, pagination, item variants, modifiers, scheduled availability, promotional prices, real-time push updates, and price-history tables. A separate application-wide design refresh would require its own scope decision.

## 5. Decisions requiring approval

| ID | Recommended default | Trade-off and alternative |
|---|---|---|
| D1 · Sold-out behavior | Hide unavailable dishes and empty categories from guests. Start a new category active and a new dish unavailable, with an explicit availability option on the form. | Keeps the guest menu limited to items that can be ordered. Showing a sold-out label would help guests recognize temporarily missing favorites. |
| D2 · Category lifecycle | Each dish belongs to one category. Owners can move dishes, hide and restore categories, and edit hidden items. Hiding a category preserves each dish’s availability. Use reversible hiding for removal. | Restoring a category can immediately republish previously available dishes. Explain that effect before the owner saves. Permanent deletion would require rules for references and recovery. |
| D3 · Names and descriptions | Require a category name of 1–80 characters, dish name of 1–120 and plain-text description of 1–500, after trimming. Category names are unique across the menu. Dish names are unique within a category, including hidden items. Ignore surrounding whitespace and case for equality, preserve accents. | Required descriptions add data entry but ensure a complete guest listing. Accent-aware comparison preserves distinct names. Verify that the MySQL collation implements the rule. |
| D4 · Price | Accept positive whole amounts from 1 to 999,999,999 VND inclusive. Reject missing, zero, negative, fractional or out-of-range amounts before writing. Display grouped digits and VND. | A nine-digit ceiling is a proposed demo limit. Free items or a different ceiling require a business decision. |
| D5 · Browsing and freshness | Return the small menu in one grouped response. Sort categories and dishes by name ascending with ID as the tie-breaker. Offer category navigation. Fetch on page entry or reload. | Keeps the first version simple. Owners cannot curate display order, and already-open pages may temporarily show older prices. |
| D6 · Concurrent edits | Include a version on owner records and reject stale updates with 409. Keep the attempted values visible and offer reload. | An additional field and conflict state protect prices and availability across tabs. Last-write-wins would reduce the work and allow silent overwrites. |

These are the only proposed business and product defaults awaiting a decision. The technical details in the backlog are subject to repository inspection and your ticket-level review.

## 6. Ticket backlog with detailed acceptance criteria

**Priority.** P0 covers data integrity and the access boundary. P1 covers the guest and owner workflows and release verification. Both priorities are required for release acceptance. S denotes a narrow change and M denotes a feature with multiple outcomes to test. Each ticket is a separate review unit.

### Epic A · Menu data and owner operations

### R2-01 · Add the menu schema

**P0 · M · Depends on the accepted R1 baseline and approval of D1–D4 and D6**

**Objective and business context.** Give each category and dish a stable identity so price and visibility edits preserve the same records for future orders.

**Scope.** Add the next Flyway migration and minimal persistence mappings, with category ownership, exact price, visibility, version and name constraints. Start with an empty menu.

**Acceptance criteria**

1. A clean schema and an existing R1 schema both migrate successfully. A second startup applies the migration zero additional times. Existing staff records and R1 migration checksums are preserved.
2. MySQL rejects orphan dishes, duplicate category names and duplicate dish names within a category. The same dish name can be used across categories. Case-only duplicates fail and the approved accent rule is demonstrated.
3. The schema enforces non-null required fields, valid stored price range, foreign keys and the proposed initial state. Both entities have stable identifiers and version fields. An update can preserve IDs while changing names. The public readiness check still succeeds.

**Testing.** Run a focused MySQL migration and constraint check against disposable databases. Record the applied version, upgrade result, representative failed inserts and unchanged staff identity count. Test fractional rejection in R2-03 before a database conversion can round the input.

### R2-02 · Manage categories through the owner API

**P0 · M · Depends on R2-01**

**Objective and business context.** Let the owner organize the menu and temporarily hide an entire category while retaining its dishes.

**Scope.** Owner category list, create, rename, activate and deactivate operations. Apply R1 role checks and CSRF to the concrete endpoints.

**Acceptance criteria**

1. An owner can create a category, see it in the complete list and rename it without changing its ID. A successful edit advances its version.
2. Blank and overlong names return 400. A duplicate returns 409 even when the original is hidden. A missing target returns 404. A stale version returns 409 and preserves the newer edit.
3. Deactivation and reactivation change only the category state. A fixture containing one available and one unavailable dish retains both original dish flags.
4. All owner operations satisfy the section 9 access matrix. Rejected requests leave the database unchanged.

**Testing.** Unit-test trimming, length limits, conflicts and state changes. Use the actual security chain for category requests and a focused persistence check for duplicate conflicts and preserved dish flags.

### R2-03 · Manage dishes, prices and availability through the owner API

**P0 · M · Depends on R2-01 and R2-02**

**Objective and business context.** Let the owner maintain accurate descriptions, prices and availability without replacing existing dishes.

**Scope.** List all dishes, create and edit a dish, change category, and toggle availability. Reuse the category ticket’s validation and conflict conventions.

**Acceptance criteria**

1. The owner can create a dish under an existing category and edit each approved field. The complete owner list includes hidden dishes and their current versions. A move preserves the dish ID.
2. A missing category reference returns 404. A move into a category with an existing matching dish returns 409. Neither failure changes the original association, name or price.
3. Both price boundaries in D4 succeed. Zero, negative, missing, fractional and above-limit amounts return 400 with a field error. D3 text limits are enforced on create and update. Missing or blank required text returns 400.
4. Two edits based on one version yield one successful change and one 409. The persisted record matches the successful edit. Owner access and CSRF failures satisfy the section 9 matrix.

**Testing.** Parameterize service tests for invalid input and boundary values. Exercise real owner endpoints with the security chain, and use MySQL to verify a stale price update, a duplicate move and rollback after a failed change.

### Epic B · Guest menu

### R2-04 · Serve the public menu

**P0 · S · Depends on R2-01 and D5**

**Objective and business context.** Give guests a reliable view of available items while keeping owner-only records private.

**Scope.** Add the grouped public read, explicit public GET permission, a limited response DTO and deterministic ordering. Test fixtures allow this ticket to run independently of owner UI work.

**Acceptance criteria**

1. Anonymous, employee and owner requests return the same public projection. A guest needs neither a login nor a CSRF bootstrap to read it.
2. Only active categories with at least one available dish appear. The four combinations of category and dish state yield exactly one visible combination. A fully hidden menu returns 200 and an empty list.
3. Names, descriptions and prices match stored data. Categories and dishes follow D5. Hidden data, version fields and management flags are absent from the response.
4. The public access rule covers the menu read only. An attempted public write cannot mutate anything. Existing readiness, authentication and protected endpoints retain their access rules.

**Testing.** Test the four visibility combinations and ordering. Exercise the real filter chain anonymously. Compare database query counts with one and several categories to detect per-row queries.

### R2-05 · Build the responsive guest menu

**P1 · M · Depends on R2-04**

**Objective and business context.** Let a customer quickly find a dish and its price on a phone or desktop without signing in.

**Scope.** Add public navigation and the menu route, grouped rendering, category navigation, VND formatting and loading, empty and error states.

**Acceptance criteria**

1. A guest opens the menu directly or from the public shell, including after a hard refresh. A missing staff session never forces the guest to sign in.
2. Selecting a category takes the guest to its dishes. Each dish shows its name, description and formatted price. The amount 65000 displays as 65,000 VND.
3. While the request is pending, a loading state appears. A successful empty response shows an empty-menu message. A failed request shows a retry action that can recover without refreshing the browser.
4. Long text wraps at both target widths. The menu remains keyboard accessible. Reloading after a price or visibility change retrieves the current public data.

**Testing.** Vitest covers guest navigation, HTTP requests, loading, success, empty, failure, retry, rendering and price formatting. Check the two viewport widths with long names and descriptions.

### Epic C · Owner workspace

### R2-06 · Add the owner category editor

**P1 · S · Depends on R2-02**

**Objective and business context.** Give the owner a starting point for an empty menu and a way to manage category visibility.

**Scope.** Add owner menu navigation, category list and reactive form, including rename, hide and restore actions.

**Acceptance criteria**

1. The owner can open the editor after login or reload. Guest and employee direct navigation follow the R1 guard behavior. The empty view offers category creation.
2. The form validates the category name under D3 and prevents duplicate submissions while saving. Successful saves show the persisted record and updated version without a full browser refresh.
3. The owner can hide or restore a category and sees the effect on guest visibility before saving. Hidden categories remain editable.
4. Duplicate names show a field-level message. Stale edits offer reload and keep attempted values visible. A failed save never displays success.

**Testing.** Use Vitest to cover routing, form validation, outgoing payloads, double-submit prevention, successful edits, conflicts and recovery. Verify one real owner save through the development proxy.

### R2-07 · Add the owner dish editor

**P1 · M · Depends on R2-03 and R2-06**

**Objective and business context.** Let the owner adjust what guests can order and what they will pay, including when a category is temporarily hidden.

**Scope.** Add dish listing and a create/edit form with category selection, name, plain-text description, whole-VND price and availability.

**Acceptance criteria**

1. When no category exists, the page directs the owner to create one. With a category present, the owner can create a dish, edit it, move it and toggle availability.
2. Display the dish’s availability and explain when a hidden category prevents publication. Reactivating a category restores only its previously available dishes.
3. The client enforces D3 and D4. A valid save sends a numeric price, the selected category ID and, for updates, the expected version. A duplicate click during save sends one request.
4. A validation error, conflict or failed request leaves the draft available for correction while the user remains authorized. On session expiry follow R1 sign-in handling. Reauthentication never triggers an automatic repeat of the failed write.

**Testing.** Vitest covers create and edit payloads, boundary values, hidden categories, changing category, availability, duplicate submissions and 400, 401, 403 and 409 outcomes. Demonstrate an owner edit and guest reload using separate browser sessions.

### Epic D · Acceptance and release evidence

### R2-08 · Verify the integrated menu and document the release

**P1 · S · Depends on R2-01 through R2-07**

**Objective and business context.** Demonstrate that real owner edits reach guests, unauthorized requests fail and the prior releases still work.

**Scope.** Run the acceptance walkthrough and regressions, collect evidence and reconcile the documentation updated by each ticket. Record defects against the relevant ticket and rerun affected checks after fixes.

**Acceptance criteria**

1. The section 2 walkthrough and section 9 access matrix pass on the release candidate. Record the same dish ID before and after changes, the guest price, and the result of the denied employee request.
2. With two owner tabs editing the same dish, the second save using the stale version receives 409. Reload shows the accepted price. A change in one tab cannot silently overwrite a newer price.
3. Fresh installation, upgrade from R1, restart, login, logout, session restoration and readiness checks pass against the same candidate. Record the tested revision and any limitations.
4. Updated docs and both independent CI reports are available for your review. Anything skipped remains explicitly pending.

**Testing.** Use the existing tooling and real local browser/proxy flow. Capture sanitized results and the hosted CI run URL. No additional end-to-end framework is proposed.

## 7. Ticket dependencies and implementation sequence

Work one ticket at a time in numeric order. The recommended order finishes the backend contract first, validates the guest experience next and completes owner editing before release verification. The dependency graph below shows the minimum prerequisites when a ticket needs to be rescheduled.

| Work | Prerequisite | Why |
|---|---|---|
| R2-01 | Accepted R1 baseline and relevant decisions | Establish data and integrity rules. |
| R2-02 → R2-03 | R2-01 | Dish operations use existing categories. |
| R2-04 → R2-05 | R2-01 and D5 | Guest reads can use controlled fixtures independently of owner editing. |
| R2-06 | R2-02 | Category editor uses the category contract. |
| R2-07 | R2-03 and R2-06 | Dish form needs both a dish API and a way to create categories. |
| R2-08 | All preceding tickets | Complete the owner-to-guest walkthrough and verify regressions. |

Use the preferred ticket branch → release branch → main workflow. Keep one reviewable change per ticket. Update affected API and behavior documentation with each change. Codex inspects the checkout and proposes a ticket-specific implementation plan. You approve the plan before edits and review the resulting diff and evidence before accepting the ticket.

## 8. Risks and mitigation strategies

| Risk or edge case | Mitigation and evidence |
|---|---|
| Guest menu returns 401 or owner data leaks | Permit only the agreed public read and exercise the production filter chain. Check the response field list and hidden records directly. |
| An expired session or stale CSRF token interrupts an edit | Keep R1 recovery behavior, distinguish 401 from 403, and avoid automatic write retries. Recheck the stored price after a failed save. |
| Two tabs overwrite a price | D6 version checks reject the stale write. Verify that only one change persists. |
| Two names compare differently in Java and MySQL | Trim at the service boundary, choose a matching database comparison strategy, enforce unique keys and exercise accented, case-only and whitespace examples on MySQL. |
| MySQL converts fractional input to a whole amount | Reject fractional VND in the API before persistence. Verify 65000.5 is rejected and the previously stored price is preserved. |
| A restored category republishes unexpected dishes | Preserve individual flags and explain the restore behavior. Test a category with a mix of available and unavailable dishes. |
| A future menu price edit changes historical totals | Keep stable IDs and avoid destructive removal. R4 must copy names and prices onto order lines when added. Record that requirement in the architecture notes. |

## 9. Testing strategy and quality gates

### Access matrix for real menu endpoints

| Scenario | Expected outcome |
|---|---|
| Guest, employee or owner reads public menu | 200 and identical public fields for the same stored state |
| Anonymous client reads an owner endpoint | 401 |
| Employee reads an owner endpoint or writes with valid CSRF | 403 and zero mutations |
| Owner reads a management list | 200 including hidden records |
| Owner submits a valid create or edit with valid CSRF | 201 or 200 respectively, with saved data |
| Owner writes with missing or invalid CSRF | 403 and zero mutations |
| Anonymous write to an owner endpoint with a valid CSRF token | 401 and zero mutations |
| Session expires during editing | The API rejects the save. Verify that the client handles session loss, and separately exercise invalid CSRF because that check can return 403 before authorization. |

### Verification requirements

| Area | Required evidence |
|---|---|
| Angular | Production build, lint, formatting and Vitest results. Cover observable form behavior, route access, loading and error states, HTTP contracts and guest rendering. Check keyboard use and both target widths. |
| Spring Boot | Maven Wrapper verification, focused JUnit and Mockito business tests, DTO validation and safe exception mapping. Use service transactions for writes. Return actionable errors without SQL, stack traces or credentials. |
| Unit coverage | Existing **81% minimum line coverage independently** for frontend and backend. Keep all business-critical sources in scope. A missing report is a failed check. Measure integration tests separately. |
| Integration | Keep three focused groups covering real security rules and CSRF, MySQL migration and integrity, and persistence of visibility and concurrent updates. Use the current Spring test setup and isolated MySQL. |
| GitHub Actions | Preserve both existing quality checks and verify they run for ticket PRs into the release branch and the release PR into main. Record the tested SHA, run URL, pass/fail results and coverage percentages. If a merge commit is tested, identify it and its PR head accurately. Use separate recorded results for any local-only integration checks. |
| Documentation | Update existing requirements and API docs with approved rules, fields, access and errors. Explain first menu creation in the README. Update architecture notes for menu ownership and the future order snapshot boundary. Update roadmap status on acceptance. |

Technical references for review include [Spring Security request matching](https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html), [Spring Security CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html), [Angular route guards](https://angular.dev/guide/routing/route-guards) and [MySQL 8.4 collation rules](https://dev.mysql.com/doc/refman/8.4/en/charset-collation-names.html).

## 10. Release Definition of Done

- [ ] You approve the Release 2 scope and D1–D6. The final ticket criteria reflect any changes.
- [ ] All eight tickets are reviewed and accepted using the diff, test output and acceptance evidence.
- [ ] The owner-to-guest walkthrough, access matrix, stale-edit check and responsive checks pass on the identified candidate.
- [ ] Fresh and upgraded databases pass migration and integrity checks. Existing staff data, authentication and readiness work after restart.
- [ ] Both independent CI checks pass at or above 81% unit-test line coverage. Separate integration results and any limitations are recorded.
- [ ] Documentation matches actual behavior. There are no unresolved failures against required acceptance criteria.
- [ ] You approve the release after reviewing the candidate evidence. Release 3 planning follows separately.
