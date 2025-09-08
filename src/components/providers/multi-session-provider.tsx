'use client'

import { SessionProvider } from 'next-auth/react'
import { ReactNode } from 'react'

interface MultiSessionProviderProps {
  children: ReactNode
}

export default function MultiSessionProvider({ children }: MultiSessionProviderProps) {
  return (
    <SessionProvider>
      {children}
    </SessionProvider>
  )
}
