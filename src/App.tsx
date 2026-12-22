import { Fragment, lazy, Suspense, useEffect } from "react";
import { HashRouter, Route, Routes, useLocation, useParams } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import { NotFoundState, TreePageSkeleton } from "@/components/states";
import Landing from "@/pages/Landing";
import { useI18n } from "@/i18n";
import type { Messages } from "@/i18n";

const CreateTree = lazy(() => import("@/pages/CreateTree"));
const PublicTree = lazy(() => import("@/pages/PublicTree"));
const GiftPicker = lazy(() => import("@/pages/GiftPicker"));
const ComposePostcard = lazy(() => import("@/pages/ComposePostcard"));

/** A new gift or tree in the URL means a fresh postcard: drop the previous draft and "sent" state. */
/** Another tree in the URL means a fresh page: no state or in-flight request carries over. */
function BySlug({ render }: { render: () => React.ReactElement }) {
  const { slug } = useParams();
  return <Fragment key={slug}>{render()}</Fragment>;
}

function KeyedCompose() {
  const { slug, giftId } = useParams();
  return <ComposePostcard key={`${slug}/${giftId}`} />;
}
const OwnerPanel = lazy(() => import("@/pages/OwnerPanel"));
const Privacy = lazy(() => import("@/pages/Legal").then((m) => ({ default: m.Privacy })));
const Login = lazy(() => import("@/pages/Login"));
const Terms = lazy(() => import("@/pages/Legal").then((m) => ({ default: m.Terms })));
const Support = lazy(() => import("@/pages/Support"));

const TITLES: [RegExp, keyof Messages["titles"]][] = [
  [/^\/crear/, "create"],
  [/^\/catalogo/, "catalog"],
  [/^\/a\/[^/]+\/regalar\/.+/, "compose"],
  [/^\/a\/[^/]+\/regalar/, "pick"],
  [/^\/a\//, "tree"],
  [/^\/admin\//, "owner"],
  [/^\/entrar/, "login"],
  [/^\/cafe/, "support"],
  [/^\/privacidad/, "privacy"],
  [/^\/condiciones/, "terms"],
];

/** Scroll to top on every route change; a unique, translated document title. */
function RouteEffects() {
  const { pathname } = useLocation();
  const { m } = useI18n();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  useEffect(() => {
    const match = TITLES.find(([re]) => re.test(pathname));
    document.title = match ? `${m.titles[match[1]]} · AntiAbeto` : m.titles.home;
  }, [pathname, m]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <TooltipProvider delayDuration={250}>
        <RouteEffects />
        <Layout>
          <Suspense fallback={<TreePageSkeleton />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/crear" element={<CreateTree />} />
              <Route path="/catalogo" element={<GiftPicker />} />
              <Route path="/a/:slug" element={<BySlug render={() => <PublicTree />} />} />
              <Route path="/a/:slug/regalar" element={<BySlug render={() => <GiftPicker />} />} />
              <Route path="/a/:slug/regalar/:giftId" element={<KeyedCompose />} />
              <Route path="/admin/:slug" element={<BySlug render={() => <OwnerPanel />} />} />
              <Route path="/entrar" element={<Login />} />
              <Route path="/cafe" element={<Support />} />
              <Route path="/privacidad" element={<Privacy />} />
              <Route path="/condiciones" element={<Terms />} />
              <Route path="*" element={<NotFoundState />} />
            </Routes>
          </Suspense>
        </Layout>
        <Toaster position="top-center" richColors={false} />
      </TooltipProvider>
    </HashRouter>
  );
}
