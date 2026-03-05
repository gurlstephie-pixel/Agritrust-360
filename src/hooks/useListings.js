// Agritrust 360/src/hooks/useListings.js
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext.jsx'

/**
 * Returns listings state + helpers.
 * When Supabase is available, you can extend this to call listingService.
 * For now it reads/writes from AuthContext (shared mock state).
 */
export function useListings() {
  const { listings, setListings } = useContext(AuthContext)

  function addListing(listing) {
    setListings(prev => [listing, ...prev])
  }

  function updateListing(id, patch) {
    setListings(prev => prev.map(l => l.id === id ? { ...l, ...patch } : l))
  }

  function removeListing(id) {
    setListings(prev => prev.filter(l => l.id !== id))
  }

  return { listings, addListing, updateListing, removeListing }
}