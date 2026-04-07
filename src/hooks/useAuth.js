// src/hooks/useAuth.js
import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext.jsx";
import { supabase } from "../lib/supabase.js";

const DEMO_USER_ID = "demo-user";

function isMissingColumnError(error) {
  const msg = String(error?.message || "").toLowerCase();
  return error?.code === "42703" || error?.code === "PGRST204" || msg.includes("does not exist") || msg.includes("schema cache");
}

const MOCK_LISTINGS = [
  {
    id: "mock-1",
    crop: "Organic Tomatoes",
    farmer_id: DEMO_USER_ID,
    quantity_kg: 500,
    price_per_kg: 45,
    current_bid: 58,
    bid_count: 7,
    quality: "Grade A",
    status: "active",
    image_url: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=400",
  },
  {
    id: "mock-2",
    crop: "Basmati Rice",
    farmer_id: DEMO_USER_ID,
    quantity_kg: 2000,
    price_per_kg: 80,
    current_bid: 85,
    bid_count: 3,
    quality: "Grade A",
    status: "active",
    image_url: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400",
  },
];

const MOCK_BIDS = [
  {
    id: "bid-1",
    listing_id: "mock-1",
    bid_amount: 58,
    status: "winning",
    trader_id: "T001",
  },
];

const MOCK_TRANSACTIONS = [
  {
    id: "txn-1",
    listing_crop: "Organic Tomatoes",
    total_amount: 29000,
    status: "settled",
    trader_id: "T001",
    farmer_id: DEMO_USER_ID,
    created_at: new Date().toISOString(),
  },
];

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be inside AuthProvider");
  }

  const { user, isDemoUser, loading: authLoading } = ctx;

  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [userBids, setUserBids] = useState([]);
  const [userTransactions, setUserTransactions] = useState([]);

  useEffect(() => {
    if (!user || authLoading) return;

    if (isDemoUser) {
      setProfile({
        id: user?.id || DEMO_USER_ID,
        name: user?.name || "Demo User",
        role: user.role || "farmer",
      });
      setListings([...(ctx.listings || [])]);
      setUserBids([...(ctx.userBids || [])]);
      setUserTransactions([...(ctx.userTransactions || [])]);
      return;
    }

    const userId = user.id;
    if (!userId) return;

    const refreshAll = async () => {
      const profileResp = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (profileResp.error) console.error("Profile:", profileResp.error.message);
      setProfile(profileResp.data || null);

      let listingsQuery = supabase
        .from("listings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      const role = (user.role || "").toLowerCase()

      if (role === "farmer") {
        listingsQuery = listingsQuery.eq("farmer_id", userId);
      } else if (role === "logistics") {
        // Include 'bidding' so logistics AI Insights can see listings with active bidding activity
        listingsQuery = listingsQuery.in("status", ["active", "pending", "bidding"]);
      } else {
        listingsQuery = listingsQuery.in("status", ["active", "pending", "bidding"]);
      }

      const listingsResp = await listingsQuery;
      if (listingsResp.error) console.error("Listings:", listingsResp.error.message);
      setListings(listingsResp.data || []);

      const bidsResp = await supabase
        .from("bids")
        .select(`
          *,
          listings (id, crop, current_bid, bid_count, price_per_kg, status)
        `)
        .eq("trader_id", userId)
        .order("created_at", { ascending: false });
      if (bidsResp.error) console.error("Bids:", bidsResp.error.message);
      const normalizedBids = (bidsResp.data || []).map((b) => ({
        ...b,
        amount: Number(b.amount || b.bid_amount || 0),
      }))
      setUserBids(normalizedBids);

      let txResp = await supabase
        .from("transactions")
        .select("*")
        .or(`trader_id.eq.${userId},farmer_id.eq.${userId},logistics_id.eq.${userId}`)
        .order("created_at", { ascending: false });

      if (txResp.error && isMissingColumnError(txResp.error)) {
        // Fallback for older schema that still uses mediator_id
        txResp = await supabase
          .from("transactions")
          .select("*")
          .or(`trader_id.eq.${userId},farmer_id.eq.${userId},mediator_id.eq.${userId}`)
          .order("created_at", { ascending: false });
      }

      if (txResp.error && isMissingColumnError(txResp.error)) {
        // Last fallback: only columns that always exist in both schemas
        txResp = await supabase
          .from("transactions")
          .select("*")
          .or(`trader_id.eq.${userId},farmer_id.eq.${userId}`)
          .order("created_at", { ascending: false });
      }

      if (txResp.error) console.error("Transactions:", txResp.error.message);
      setUserTransactions(txResp.data || []);
    };

    refreshAll();

    const intervalId = setInterval(refreshAll, 8000);
    const onFocus = () => refreshAll();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, isDemoUser, authLoading, ctx.listings, ctx.userBids, ctx.userTransactions]);

  return {
    ...ctx,
    profile,
    listings,
    userBids,
    userTransactions,
    isLoading: authLoading,
  };
}
