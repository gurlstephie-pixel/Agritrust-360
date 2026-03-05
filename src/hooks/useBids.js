// Agritrust 360/src/hooks/useBids.js
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext.jsx'

export function useBids() {
  const { bids, setBids, listings, setListings } = useContext(AuthContext)

  /** Place a new bid and update leading/outbid statuses */
  function placeBid({ listingId, traderId, traderName, amount }) {
    const newBid = {
      id: Date.now(),
      listingId,
      traderId,
      traderName,
      amount,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      status: 'leading',
    }
    // Mark previous leading bids as outbid
    setBids(prev => [
      newBid,
      ...prev.map(b => b.listingId === listingId && b.status === 'leading'
        ? { ...b, status: 'outbid' }
        : b
      ),
    ])
    // Update listing currentBid + bidCount
    setListings(prev => prev.map(l => l.id === listingId
      ? { ...l, currentBid: amount, bidCount: (l.bidCount || 0) + 1, status: 'bidding' }
      : l
    ))
  }

  function bidsForListing(listingId) {
    return bids.filter(b => b.listingId === listingId)
  }

  function myBids(traderId) {
    return bids.filter(b => b.traderId === traderId)
  }

  return { bids, placeBid, bidsForListing, myBids }
}