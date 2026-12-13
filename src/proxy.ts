import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { RETURN_TO_HEADER } from "@/utils/auth";
import { contentSecurityPolicy } from "@/utils/csp";

const AUTH_BASE_PATH = "/api/auth";
const ACCOUNT_COOKIE = "account_data";

/**
 * Refreshes the Keycloak access token before the page renders when it has expired, so that server components and
 * actions use a valid one and the browser gets the new cookies, and gives every page its Content Security Policy.
 * Requests to Better Auth itself, prefetches and requests without an account cookie are not refreshed.
 */
export async function proxy(request: NextRequest) {
  // The layout reads it to send a login back to this page; set here, never taken from the browser
  request.headers.set(RETURN_TO_HEADER, `${request.nextUrl.pathname}${request.nextUrl.search}`);

  const result = await refresh(request);

  // The API routes answer with files and JSON, and set a policy of their own where they need one
  if (!request.nextUrl.pathname.startsWith("/api/")) {
    result.headers.set("Content-Security-Policy", contentSecurityPolicy(process.env.NODE_ENV === "development"));
  }
  return result;
}

async function refresh(request: NextRequest): Promise<NextResponse> {
  const response = NextResponse.next({ request: { headers: request.headers } });

  const { pathname } = request.nextUrl;

  if (pathname === AUTH_BASE_PATH || pathname.startsWith(`${AUTH_BASE_PATH}/`)) {
    return response;
  }

  if (request.headers.get("next-router-prefetch") === "1") {
    return response;
  }

  const hasAccountCookie = request.cookies.getAll().some(({ name }) => name.includes(ACCOUNT_COOKIE));

  if (!hasAccountCookie) {
    return response;
  }

  try {
    const { headers } = await auth.api.getAccessToken({
      body: { useAccountCookie: true },
      headers: request.headers,
      returnHeaders: true,
    });
    const setCookies = headers.getSetCookie();

    if (setCookies.length === 0) {
      return response;
    }

    for (const setCookie of setCookies) {
      applySetCookie(request, setCookie);
    }

    const refreshed = NextResponse.next({ request: { headers: request.headers } });

    for (const setCookie of setCookies) {
      refreshed.headers.append("set-cookie", setCookie);
    }

    return refreshed;
  } catch {}

  return response;
}

/**
 * Applies a `Set-Cookie` header to the request, so the rest of this request sees the refreshed cookies; an expired
 * cookie is removed.
 */
function applySetCookie(request: NextRequest, setCookie: string) {
  const [pair, ...attributes] = setCookie.split(";").map((part) => part.trim());
  const separator = pair.indexOf("=");
  const name = pair.slice(0, separator);
  const value = pair.slice(separator + 1);
  const expired =
    value === "" ||
    attributes.some((attribute) => {
      const [key, attributeValue = ""] = attribute.split("=");

      return (
        (key.toLowerCase() === "max-age" && Number(attributeValue) <= 0) ||
        (key.toLowerCase() === "expires" && Date.parse(attributeValue) <= Date.now())
      );
    });

  if (expired) {
    request.cookies.delete(name);
  } else {
    request.cookies.set(name, value);
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|static/|stats/).*)"],
};
