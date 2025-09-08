'use client'

import { SessionProvider } from 'next-auth/react'
import { ReactNode } from 'react'
import { NotificationProvider } from './providers/notification-provider'
import { SocketProvider } from './providers/socket-provider'

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <SessionProvider>
      <SocketProvider>
        <NotificationProvider>
          {children}
        </NotificationProvider>
      </SocketProvider>
    </SessionProvider>
  )
}
