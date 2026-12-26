import { Suspense, useEffect, useState } from "react";
import { lazyPage } from "./lib/lazyPage";
import { signOut, useSession } from "./lib/auth";
import Landing from "./features/landing/Landing";
import AuthForm from "./features/auth/AuthForm";
import Legal, { LegalLinks, legalPageFor } from "./features/legal/Legal";
import { courseLinkTarget, shopRouteFor } from "./features/shop/routes";
import Login from "./features/auth/Login";
import SiteHeader from "./components/SiteHeader";
import { getStatus } from "./lib/api";
import { isPrivatePath, setPageMeta } from "./lib/meta";
import {
  clearAdminHint,
  readAdminHint,
  readSignedInHint,
  saveSignedInHint,
} from "./lib/adminHint";
import { SITE_NAME } from "./config/site";
import { bootKind } from "./lib/bootKind";
import {
  AdminPageSkeleton,
  CheckoutSkeleton,
  ConsentSkeleton,
  DashboardSkeleton,
  LandingSkeleton,
  LoginSkeleton,
  PurchasesPageSkeleton,
  ResultPageSkeleton,
  StudyRoomSkeleton,
  VisualPageSkeleton,
} from "./components/Skeleton";

// Pages that are not the first screen are separate files, downloaded only when someone opens them.
const Dashboard = lazyPage(() => import("./features/dashboard/Dashboard"));
const Admin = lazyPage(() => import("./features/admin/Admin"));
const Consent = lazyPage(() => import("./features/oauth/Consent"));
const Checkout = lazyPage(() => import("./features/shop/Checkout"));
const Pricing = lazyPage(() => import("./features/shop/Pricing"));
const Purchases = lazyPage(() => import("./features/shop/Purchases"));
const PaymentFailed = lazyPage(() =>
  import("./features/shop/PaymentResult").then((m) => ({
    default: m.PaymentFailed,
  })),
);
const PaymentSuccess = lazyPage(() =>
  import("./features/shop/PaymentResult").then((m) => ({
    default: m.PaymentSuccess,
  })),
);
const Contact = lazyPage(() => import("./features/info/Contact"));
const Faq = lazyPage(() => import("./features/info/Faq"));
const VisualPage = lazyPage(() => import("./features/visual/VisualPage"));
const StudyPage = lazyPage(() => import("./features/study/StudyPage"));

// /admin is only for people listed in ADMIN_EMAILS. Everyone else is sent back to their courses
// without ever seeing the admin page. (The server refuses the admin data too: this is the friendly layer.)
function AdminGate() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    getStatus()
      .then((s) => {
        if (!s.isAdmin) window.history.replaceState(null, "", "/dashboard");
        setAllowed(s.isAdmin);
      })
      .catch(() => {
        window.history.replaceState(null, "", "/dashboard");
        setAllowed(false);
      });
  }, []);
  // Only show the admin outline if this person was an admin last time. Everyone else sees the dashboard
  // outline, so a normal user is never shown an admin page that then jumps away.
  if (allowed === null)
    return readAdminHint() ? <AdminPageSkeleton /> : <DashboardSkeleton />;
  return allowed ? <Admin /> : <Dashboard />;
}

// What to show while we find out whether someone is logged in: a grey outline of the page
// they asked for, so nothing jumps when the real page arrives.
function bootSkeleton(path: string, signedIn: boolean) {
  switch (bootKind(path, signedIn, readAdminHint(), shopRouteFor(path)?.page)) {
    case "consent":
      return <ConsentSkeleton />;
    case "login":
      return <LoginSkeleton />;
    case "visual":
      return <VisualPageSkeleton />;
    case "study":
      return <StudyRoomSkeleton />;
    case "admin":
      return <AdminPageSkeleton />;
    case "checkout":
      return <CheckoutSkeleton />;
    case "purchases":
      return <PurchasesPageSkeleton />;
    case "result":
      return <ResultPageSkeleton />;
    case "dashboard":
      return <DashboardSkeleton />;
    default:
      return <LandingSkeleton />;
  }
}

export default function App() {
  // The login lives in a signed cookie that only the server can read; this asks the server who it belongs to.
  const { data: session, isPending } = useSession();
  // If the server never answers, do not stay on the grey skeleton forever: after 10 seconds say so, with a Retry.
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!isPending) {
      setStuck(false);
      return;
    }
    // After 6 seconds, quietly reload ONCE: a new request usually lands on a healthy server instance and the
    // page loads by itself. (A timestamp in sessionStorage allows at most one such reload a minute, so it can never loop.)
    const KEY = "auth-auto-retry";
    const retry = setTimeout(() => {
      try {
        const last = Number(sessionStorage.getItem(KEY) ?? 0);
        if (Date.now() - last > 60_000) {
          sessionStorage.setItem(KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        /* storage blocked: skip the quiet retry, the message below still appears */
      }
    }, 6_000);
    const t = setTimeout(() => setStuck(true), 10_000);
    return () => {
      clearTimeout(retry);
      clearTimeout(t);
    };
  }, [isPending]);
  const ready = !isPending;
  // Remember whether someone is signed in, so the next reload shows the right outline straight away.
  useEffect(() => {
    if (ready) saveSignedInHint(Boolean(session));
  }, [ready, session]);

  // The dashboard lives at /dashboard. A logged-in learner on "/" (or any unknown address) is moved there.
  // Logged out, /dashboard shows the login page and comes back to the dashboard after Google sign-in.
  const forward = courseLinkTarget(window.location.pathname);
  if (forward) window.history.replaceState(null, "", forward);
  const path = window.location.pathname;
  const consenting = path.startsWith("/oauth/");
  const admin = path.startsWith("/admin");
  const learn = path.startsWith("/learn/");
  const study = path === "/study" || path === "/study/";
  const legal = legalPageFor(path);
  const shop = shopRouteFor(path);
  const onDashboard = path === "/dashboard" || path === "/dashboard/";
  const onLogin = path === "/login" || path === "/login/";
  useEffect(() => {
    if (
      ready &&
      session &&
      !consenting &&
      !admin &&
      !learn &&
      !study &&
      !legal &&
      !shop &&
      !onDashboard
    ) {
      window.history.replaceState(null, "", "/dashboard");
    }
  }, [
    ready,
    session,
    consenting,
    admin,
    learn,
    study,
    legal,
    shop,
    onDashboard,
  ]);

  // Private pages (account, admin, payments) ask search engines to skip them.
  useEffect(() => {
    if (isPrivatePath(path)) setPageMeta({ title: SITE_NAME, noindex: true });
  }, [path]);

  // An AI app is asking to connect (OAuth). Log in first if needed, then ask the learner to allow it.
  // Public pages (legal, contact, FAQ, pricing) need no login. The pages that need one ask for it themselves.
  const publicPage =
    shop?.page === "contact" ? (
      <Contact />
    ) : shop?.page === "faq" ? (
      <Faq />
    ) : shop?.page === "pricing" ? (
      <Pricing signedIn={Boolean(session)} />
    ) : shop?.page === "failed" ? (
      <PaymentFailed />
    ) : null;
  const body = legal ? (
    <Legal page={legal} />
  ) : publicPage ? (
    publicPage
  ) : !ready ? (
    stuck ? (
      <main className="center">
        <h2>Still loading…</h2>
        <p className="muted">
          The server is not answering. Check your connection, then try again. If
          it keeps happening, the site may need to be redeployed or its database
          checked.
        </p>
        <button
          type="button"
          className="primary"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </main>
    ) : (
      bootSkeleton(path, readSignedInHint())
    )
  ) : learn ? (
    session ? (
      <VisualPage />
    ) : (
      <main className="center">
        <h2>Log in to see your lesson</h2>
        <AuthForm />
      </main>
    )
  ) : study ? (
    session ? (
      <StudyPage />
    ) : (
      <main className="center">
        <h2>Log in to join your group study</h2>
        <AuthForm />
      </main>
    )
  ) : shop?.page === "checkout" ? (
    <Checkout id={shop.id} session={session ?? null} />
  ) : shop?.page === "purchases" ? (
    <Purchases session={session ?? null} />
  ) : shop?.page === "success" ? (
    session ? (
      <PaymentSuccess />
    ) : (
      <main className="center">
        <h2>Log in to see your course</h2>
        <AuthForm />
      </main>
    )
  ) : consenting ? (
    session && path.startsWith("/oauth/consent") ? (
      <Consent />
    ) : session ? (
      <main className="center">
        <h2>You are logged in</h2>
        <p className="muted">Go back to your AI app and connect again.</p>
      </main>
    ) : (
      <main className="center">
        <h2>Connect your AI app</h2>
        <p className="muted">Log in first, then you can allow it.</p>
        <AuthForm />
      </main>
    )
  ) : session ? (
    admin ? (
      <AdminGate />
    ) : (
      <Dashboard />
    )
  ) : onLogin || onDashboard ? (
    <Login />
  ) : (
    <Landing />
  );

  // True whenever the dashboard (or its loading outline) is on screen. This must follow what is really
  // rendered, not only the address: a signed-in learner on "/" sees the dashboard for a moment before
  // the address changes to /dashboard, and the footer used to show there.
  const otherPage = Boolean(
    legal || publicPage || consenting || shop || learn || study,
  );
  const showsDashboard =
    !otherPage &&
    !admin &&
    (ready ? Boolean(session) : onDashboard || readSignedInHint());

  return (
    <>
      <SiteHeader
        session={session}
        onSignOut={async () => {
          await signOut();
          clearAdminHint();
          window.history.replaceState(null, "", "/");
        }}
      />
      {/* Each page is its own file, loaded when first needed. The outline shows while it arrives. */}
      <Suspense
        fallback={bootSkeleton(
          path,
          // Once the server has answered, use the answer, not the saved guess.
          ready ? Boolean(session) : readSignedInHint(),
        )}
      >
        {body}
      </Suspense>
      {/* The dashboard is an app screen: no footer there, on any device. The admin panel is one too. */}
      {/* The group-study room is a full-screen workspace: no footer there either. */}
      {!showsDashboard && !admin && !study && <LegalLinks />}
    </>
  );
}
