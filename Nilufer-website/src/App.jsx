import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Header from "./components/Header";
import Footer from "./components/Footer";
import PageTransition from "./components/PageTransition";
import ProductTransitionLayer from "./components/product/ProductTransitionLayer";
import Home from "./pages/Home";
import Collection from "./pages/Collection";
import Product from "./pages/Product";
import Finder from "./pages/Finder";
import PopularPerfumes from "./pages/PopularPerfumes";
import PopularPerfumeDetail from "./pages/PopularPerfumeDetail";
import CreateYourScent from "./pages/CreateYourScent";
import Contact from "./pages/Contact";
import Checkout from "./pages/Checkout";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import Account from "./pages/Account";
import AccountProfile from "./pages/AccountProfile";
import AccountAddresses from "./pages/AccountAddresses";
import AccountOrders from "./pages/AccountOrders";
import AccountOrderDetail from "./pages/AccountOrderDetail";
import Wishlist from "./pages/Wishlist";
import Search from "./pages/Search";
import TrackOrder from "./pages/TrackOrder";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import { Privacy, Terms, Shipping } from "./pages/Legal";
import { useProductTransition } from "./context/ProductTransitionContext";

const BottleStudio = lazy(() => import("./pages/BottleStudio"));

function ShopSlugRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/shop/${slug}`} replace />;
}

function App() {
  const location = useLocation();
  const { handoff } = useProductTransition();
  const isAuth =
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/forgot-password" ||
    location.pathname === "/reset-password";
  const isCollection = location.pathname === "/collection";
  const isShop = location.pathname === "/shop" || location.pathname.startsWith("/shop/");
  const isProduct = location.pathname.startsWith("/product/");
  const isAtelier = location.pathname === "/create-your-scent";
  const isStudio = location.pathname === "/bottle-studio";
  const isAccount =
    location.pathname.startsWith("/account") ||
    location.pathname.startsWith("/wishlist");
  const isCheckout =
    location.pathname.startsWith("/checkout") ||
    location.pathname.startsWith("/search") ||
    location.pathname === "/privacy" ||
    location.pathname === "/terms" ||
    location.pathname === "/shipping" ||
    location.pathname === "/track-order";
  const isScene =
    location.pathname === "/find-your-scent" || location.pathname === "/contact";
  const cinematicNav = Boolean(handoff);

  return (
    <div
      className={`app-shell${isAuth ? " auth-mode" : ""}${isScene ? " finder-mode" : ""}${isCollection || isShop || isAtelier || isProduct || isAccount ? " collection-mode" : ""}${isShop ? " popular-mode" : ""}${isStudio ? " bottle-studio-mode" : ""}${isCheckout ? " checkout-mode" : ""}${cinematicNav ? " product-transition-active" : ""}`}
    >
      <Header />
      <ProductTransitionLayer />
      <AnimatePresence mode="wait">
        <PageTransition pageKey={location.pathname} cinematic={cinematicNav || isProduct}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/collection" element={<Collection />} />
            <Route path="/product/:slug" element={<Product />} />
          <Route path="/find-your-scent" element={<Finder />} />
            <Route path="/shop" element={<PopularPerfumes />} />
            <Route path="/shop/:slug" element={<PopularPerfumeDetail />} />
            <Route path="/popular-perfumes" element={<Navigate to="/shop" replace />} />
            <Route path="/popular-perfumes/:slug" element={<ShopSlugRedirect />} />
            <Route path="/scent-archive" element={<Navigate to="/shop" replace />} />
            <Route path="/create-your-scent" element={<CreateYourScent />} />
          <Route
              path="/bottle-studio"
              element={
                <Suspense fallback={null}>
                  <BottleStudio />
                </Suspense>
              }
            />
            <Route path="/contact" element={<Contact />} />
            <Route path="/our-story" element={<Navigate to="/" replace />} />
            <Route path="/discovery-set" element={<Navigate to="/collection" replace />} />
            <Route path="/search" element={<Search />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/checkout/success" element={<CheckoutSuccess />} />
            <Route path="/account" element={<Account />} />
            <Route path="/account/profile" element={<AccountProfile />} />
            <Route path="/account/addresses" element={<AccountAddresses />} />
            <Route path="/account/orders" element={<AccountOrders />} />
            <Route path="/account/orders/:publicId" element={<AccountOrderDetail />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/shipping" element={<Shipping />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </PageTransition>
      </AnimatePresence>
      {!isAuth && !isScene && !isCollection && !isShop && !isAtelier && !isStudio && !isProduct && !isCheckout && !isAccount && <Footer />}
    </div>
  );
}

export default App;
