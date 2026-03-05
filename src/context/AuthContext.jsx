// Agritrust 360/src/context/AuthContext.jsx
import { createContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import {
  MOCK_LISTINGS,
  MOCK_BIDS,
  MOCK_TRANSACTIONS
} from '../lib/constants.js'

export const AuthContext = createContext(null)

/* ---------------- DEMO USERS ---------------- */

const DEMO_MAP = {
  'farmer@demo.com':   { id: 'F001', role: 'farmer' },
  'trader@demo.com':   { id: 'T001', role: 'trader' },
  'mediator@demo.com': { id: 'M001', role: 'mediator' },
}

const DEMO_IDS = ['F001', 'T001', 'M001']

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const [listings, setListings] = useState(MOCK_LISTINGS)
  const [bids, setBids] = useState(MOCK_BIDS)
  const [transactions, setTransactions] = useState(MOCK_TRANSACTIONS)

  /* ---------------- SESSION INIT ---------------- */

  useEffect(() => {
    if (!supabase) {
      const stored = sessionStorage.getItem('agri_mock_user')
      if (stored) setUser(JSON.parse(stored))
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) loadProfile(session.user)
      else setLoading(false)
    })

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) loadProfile(session.user)
        else {
          setUser(null)
          setLoading(false)
        }
      })

    return () => subscription.unsubscribe()
  }, [])

  /* ---------------- PROFILE LOAD ---------------- */

  async function loadProfile(authUser) {
    const demo = DEMO_MAP[authUser.email]

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle()

      applyUser(authUser, profile, demo)

      if (!profile) {
        await supabase.from('profiles').upsert({
          id: authUser.id,
          name: authUser.email.split('@')[0],
          email: authUser.email,
          role: demo?.role || 'farmer'
        })
      }
    } catch (err) {
      console.error('Profile error:', err)
      applyUser(authUser, null, demo)
    } finally {
      setLoading(false)
    }
  }

  function applyUser(authUser, profile, demo) {
    setUser({
      ...authUser,
      ...(profile || {}),
      id: demo ? demo.id : authUser.id,
      supabaseId: authUser.id,
      role: profile?.role || demo?.role || 'farmer',
      name: profile?.name || authUser.email.split('@')[0],
      email: authUser.email,
    })
  }

  /* ---------------- LOGIN ---------------- */

  async function login(email, password) {
    if (!email || !password) {
      return { error: 'Email and password required' }
    }

    // Demo login (NO Supabase call)
    if (DEMO_MAP[email]) {
      const demoUser = {
        id: DEMO_MAP[email].id,
        role: DEMO_MAP[email].role,
        name: email.split('@')[0],
        email,
      }

      setUser(demoUser)
      sessionStorage.setItem('agri_mock_user', JSON.stringify(demoUser))
      return { data: demoUser }
    }

    const { data, error } =
      await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      console.error('[Auth] Login error:', error.message)
      return { error: error.message }
    }

    return { data }
  }

  /* ---------------- SIGN OUT ---------------- */

  async function signOut() {
    try {
      if (supabase) await supabase.auth.signOut()
    } catch (err) {
      console.error('Sign out error:', err)
    }

    sessionStorage.removeItem('agri_mock_user')
    setUser(null)
  }

  /* ---------------- HELPERS ---------------- */

  const isDemoUser = DEMO_IDS.includes(user?.id)

  const userListings = listings.filter(l => l.farmerId === user?.id)
  const userBids = bids.filter(b => b.traderId === user?.id)
  const userTransactions = transactions.filter(t =>
    t.farmerId === user?.id ||
    t.traderId === user?.id ||
    t.mediatorId === user?.id
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,        // ✅ login
        signOut,      // ✅ signOut
        isDemoUser,

        listings,
        setListings,
        bids,
        setBids,
        transactions,
        setTransactions,

        userListings,
        userBids,
        userTransactions,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}