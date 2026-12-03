# Vendor the Credit Key JavaScript SDK

- Date: 2026-12-03
- Status: Accepted

## Context

Storefront and admin loaded an unversioned copy of the SDK from unpkg. That script could change between module releases, and Magento's built-in SRI does not cover custom remote scripts.

## Decision

Vendor the exact minified UMD artifact from `@credit-key/creditkey-js@1.3.1` in `view/base`. Define the existing `creditkeysdk` alias once for both areas. Record provenance and digests in the SDK lock file and check the asset and mapping in the Node regression suite. Let Magento manage the deployed integrity hashes rather than installing a custom RequireJS hook.

## Consequences

SDK changes require an explicit module update and a static-content redeploy. The unpkg CSP allowance stays because the Hyvä companion module still loads remotely. Migrating that integration and then removing the allowance are follow-up work.
