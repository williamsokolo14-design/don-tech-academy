import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/login",
  publicRoutes: [
    "/",
    "/programmes",
    "/courses/*",
    "/verify/*",
    "/login",
    "/register",
    "/api/auth/*",
    "/api/certificates/verify/*",
    "/api/resources/*",
    "/api/payments/paystack/webhook"
  ]
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
