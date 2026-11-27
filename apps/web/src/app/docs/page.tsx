import type { Metadata } from "next";
import { cookies } from "next/headers";

import { ApiDocs, DocsSignIn } from "@/components/api-docs";

/**
 * The docs page (item 54): how an approved organisation uses the verification
 * API, for a signed-in organisation since the owner's direction of 27 November
 * 2026. The whole map of routes is added for a holder of `docs.read_internal`.
 *
 * Whether a session cookie is present is only a hint, as on the front page: a
 * visitor with neither is asked to sign in without the page asking the API
 * anything. With one, the API decides (see `ApiDocs`).
 */

export const metadata: Metadata = {
  title: "API documentation",
  description:
    "How an organisation approved by NURTW Anambra State Council uses the verification API.",
};

/** The API's `SESSION_COOKIE_NAME`. */
const SESSION_COOKIE = "nurtw_session";
/** The API's `PORTAL_COOKIE_NAME`. */
const PORTAL_COOKIE = "nurtw_portal_session";

export default async function DocsPage() {
  const jar = await cookies();
  const officerSignedIn = jar.has(SESSION_COOKIE);
  const portalSignedIn = jar.has(PORTAL_COOKIE);
  if (!officerSignedIn && !portalSignedIn) {
    return <DocsSignIn />;
  }
  return (
    <ApiDocs
      officerSignedIn={officerSignedIn}
      portalSignedIn={portalSignedIn}
    />
  );
}
