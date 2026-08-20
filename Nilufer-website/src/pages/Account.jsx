import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AccountFrame from "../components/AccountFrame";
import { useAuth } from "../context/AuthContext";

const tiles = [
  {
    to: "/account/orders",
    kicker: "01",
    title: "Orders",
    copy: "Every composition placed with NİLÜFER, from packing to the door.",
  },
  {
    to: "/account/profile",
    kicker: "02",
    title: "Profile",
    copy: "Your name, phone, and the password that keeps the atelier yours.",
  },
  {
    to: "/account/addresses",
    kicker: "03",
    title: "Addresses",
    copy: "Where the bottle should arrive — Beirut, and beyond.",
  },
  {
    to: "/wishlist",
    kicker: "04",
    title: "Wishlist",
    copy: "Scents you are still living with, before they become a bottle.",
  },
];

export default function Account() {
  const { user } = useAuth();
  const raw = user?.name?.split(" ")[0] || "there";
  const firstName = raw.charAt(0).toUpperCase() + raw.slice(1);

  return (
    <AccountFrame
      title={`Welcome, ${firstName}.`}
      lead="A quiet desk for your orders, addresses, and saved scents."
      path="/account"
      description="Your NİLÜFER profile, addresses and orders."
    >
      <div className="account-tiles">
        {tiles.map((tile) => (
          <Link className="account-tile" key={tile.to} to={tile.to}>
            <span className="account-tile-kicker">{tile.kicker}</span>
            <div>
              <h2>{tile.title}</h2>
              <p>{tile.copy}</p>
            </div>
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </div>
    </AccountFrame>
  );
}
