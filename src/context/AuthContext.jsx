// agriconnect/src/context/AuthContext.jsx
import { createContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { MOCK_USERS, MOCK_LISTINGS, MOCK_BIDS, MOCK_TRANSACTIONS } from '../lib/constants.js'

export const AuthContext = createContext(null)

// Demo accounts — detected by email only (no hardcoded UUIDs)
// Supabase assigns whatever UUID it wants, we just need the email match
const DEMO_MAP = {
  'farmer@demo.com':   { id: 'F001', role: 'farmer'   },
  'trader@demo.com':   { id: 'T001', role: 'trader'   },
  'mediator@demo.com': { id: 'M001', role: 'mediator' },
}

const DEMO_IDS = ['F001', 'T001', 'M001']

export function AuthProvider({ children }) {
  const [user,         setUser]         = useState(null)
  const [loading,      setLoading]      = useState(true)
  const [listings,     setListings]     = useState(MOCK_LISTINGS)
  const [bids,         setBids]         = useState(MOCK_BIDS)
  const [transactions, setTransactions] = useState(MOCK_TRANSACTIONS)

  useEffect(() => {
    if (!supabase) {
      const stored = sessionStorage.getItem('agri_mock_user')
      if (stored) { try { setUser(JSON.parse(stored)) } catch (_) {} }
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) _loadProfile(session.user)
      else setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.user) _loadProfile(session.user)
      else { setUser(null); setLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function _loadProfile(authUser) {
    // Check if this is a demo account by email
    const demo = DEMO_MAP[authUser.email]

    try {
      // Race profile fetch against 4s timeout
      const result = await Promise.race([
        supabase
          .from('profiles')
          .select('id, name, role, email, phone, location')
          .eq('id', authUser.id)
          .maybeSingle(),
        new Promise(resolve =>
          setTimeout(() => resolve({ data: null, timedOut: true }), 4000)
        )
      ])

      if (result.timedOut) {
        _applyUser(authUser, null, demo)
        return
      }

      const { data: profile, error } = result

      if (error) {
        console.error('[Auth] Profile error:', error.message)
        _applyUser(authUser, null, demo)
        return
      }

      _applyUser(authUser, profile, demo)

      // No profile yet — create one silently in background
      if (!profile) {
        const name = authUser.user_metadata?.name || authUser.email.split('@')[0]
        const role = authUser.user_metadata?.role  || demo?.role || 'farmer'
        supabase.from('profiles')
          .upsert({ id: authUser.id, name, email: authUser.email, role }, { onConflict: 'id' })
          .then(() => {})
      }
    } catch (err) {
      console.error('[Auth] Unexpected:', err)
      _applyUser(authUser, null, demo)
    } finally {
      setLoading(false)
    }
  }

  function _applyUser(authUser, profile, demo) {
    // Role priority: DB profile → auth metadata → demo map → default
    const role = profile?.role
              || authUser.user_metadata?.role
              || demo?.role
              || 'farmer'

    const name = profile?.name
              || authUser.user_metadata?.name
              || authUser.email.split('@')[0]

    setUser({
      ...authUser,
      ...(profile || {}),
      // ✅ Demo users get mock ID (F001/T001/M001) for data filtering
      // Real users keep their Supabase UUID
      id:       demo ? demo.id : authUser.id,
      role,
      name,
      email:    profile?.email    || authUser.email,
      phone:    profile?.phone    || null,
      location: profile?.location || null,
    })
  }

  async function login(email, password) {
    if (!supabase) {
      const mock = MOCK_USERS[email]
      if (!mock || mock.password !== password) return { error: 'Invalid email or password.' }
      const u = { email, ...mock }
      setUser(u)
      sessionStorage.setItem('agri_mock_user', JSON.stringify(u))
      return { data: u }
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    return { data }
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut()
    sessionStorage.removeItem('agri_mock_user')
    setUser(null)
  }

  const addListing    = (l)     => setListings(p => [l, ...p])
  const updateListing = (id, u) => setListings(p => p.map(l => l.id === id ? { ...l, ...u } : l))
  const addBid        = (b)     => setBids(p => [b, ...p])

  const isDemoUser       = DEMO_IDS.includes(user?.id)
  const userListings     = listings.filter(l => l.farmerId   === user?.id)
  const userBids         = bids.filter(b      => b.traderId   === user?.id)
  const userTransactions = transactions.filter(t =>
    t.farmerId === user?.id || t.traderId === user?.id || t.mediatorId === user?.id
  )

  return (
    <AuthContext.Provider value={{
      user, loading, isDemoUser,
      listings, setListings, addListing, updateListing,
      bids, setBids, addBid,
      transactions, setTransactions,
      userListings, userBids, userTransactions,
      login, logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}