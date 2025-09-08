import { useSession, signIn, signOut } from 'next-auth/react'
import { useState, useEffect } from 'react'

export interface MultiSessionUser {
  id: string
  email: string
  name: string | null
  role: 'BUYER' | 'SUPPLIER' | 'ADMIN'
  sessionPrefix: string
  [key: string]: any
}

export interface MultiSessionState {
  buyer: MultiSessionUser | null
  supplier: MultiSessionUser | null
  admin: MultiSessionUser | null
  currentUser: MultiSessionUser | null
  isLoading: boolean
}

export function useMultiSession() {
  const { data: session, status } = useSession()
  const [multiSession, setMultiSession] = useState<MultiSessionState>({
    buyer: null,
    supplier: null,
    admin: null,
    currentUser: null,
    isLoading: true
  })

  useEffect(() => {
    if (status === 'loading') {
      setMultiSession(prev => ({ ...prev, isLoading: true }))
      return
    }

    if (status === 'unauthenticated') {
      setMultiSession({
        buyer: null,
        supplier: null,
        admin: null,
        currentUser: null,
        isLoading: false
      })
      return
    }

    if (session?.user) {
      const user = session.user as MultiSessionUser
      const userType = user.sessionPrefix || user.role

      setMultiSession(prev => {
        const newState = { ...prev }
        
        // Update the specific user type session
        if (userType === 'BUYER') {
          newState.buyer = user
        } else if (userType === 'SUPPLIER') {
          newState.supplier = user
        } else if (userType === 'ADMIN') {
          newState.admin = user
        }

        // Set current user based on the most recent login
        newState.currentUser = user
        newState.isLoading = false
        
        return newState
      })
    }
  }, [session, status])

  const loginAsUser = async (email: string, password: string, userType: 'BUYER' | 'SUPPLIER' | 'ADMIN') => {
    try {
      const result = await signIn('credentials', {
        email,
        password,
        userType,
        redirect: false,
      })

      if (result?.error) {
        throw new Error(result.error)
      }

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Login failed' }
    }
  }

  const logoutUser = async (userType?: 'BUYER' | 'SUPPLIER' | 'ADMIN') => {
    if (userType) {
      // Logout specific user type
      setMultiSession(prev => {
        const newState = { ...prev }
        if (userType === 'BUYER') {
          newState.buyer = null
        } else if (userType === 'SUPPLIER') {
          newState.supplier = null
        } else if (userType === 'ADMIN') {
          newState.admin = null
        }
        
        // Update current user if needed
        if (newState.currentUser?.sessionPrefix === userType) {
          newState.currentUser = newState.buyer || newState.supplier || newState.admin || null
        }
        
        return newState
      })
    } else {
      // Logout all users
      await signOut({ redirect: false })
      setMultiSession({
        buyer: null,
        supplier: null,
        admin: null,
        currentUser: null,
        isLoading: false
      })
    }
  }

  const switchToUser = (userType: 'BUYER' | 'SUPPLIER' | 'ADMIN') => {
    setMultiSession(prev => {
      let targetUser: MultiSessionUser | null = null
      
      if (userType === 'BUYER') {
        targetUser = prev.buyer
      } else if (userType === 'SUPPLIER') {
        targetUser = prev.supplier
      } else if (userType === 'ADMIN') {
        targetUser = prev.admin
      }

      return {
        ...prev,
        currentUser: targetUser
      }
    })
  }

  return {
    ...multiSession,
    loginAsUser,
    logoutUser,
    switchToUser,
    hasMultipleSessions: !!(multiSession.buyer && multiSession.supplier) || 
                          !!(multiSession.buyer && multiSession.admin) || 
                          !!(multiSession.supplier && multiSession.admin),
    isLoggedInAs: (userType: 'BUYER' | 'SUPPLIER' | 'ADMIN') => {
      if (userType === 'BUYER') return !!multiSession.buyer
      if (userType === 'SUPPLIER') return !!multiSession.supplier
      if (userType === 'ADMIN') return !!multiSession.admin
      return false
    }
  }
}
