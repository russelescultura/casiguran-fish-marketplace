export interface ExtendedUser {
  id: string
  role: 'BUYER' | 'SUPPLIER' | 'ADMIN'
  name?: string | null
  email?: string | null
  phone?: string | null
  emailVerified?: Date | null
  phoneVerified?: Date | null
  image?: string | null
  createdAt: Date
  updatedAt: Date
  lastActive: Date
  address?: string | null
  businessName?: string | null
  city?: string | null
  lat?: number | null
  lng?: number | null
  province?: string | null
  supplier?: any | null
  buyer?: any | null
  sessionPrefix?: string
}

declare module 'next-auth' {
  interface Session {
    user: ExtendedUser
  }

  interface User extends ExtendedUser {}
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: 'BUYER' | 'SUPPLIER' | 'ADMIN'
    phone?: string
    emailVerified?: Date
    phoneVerified?: Date
    businessName?: string
    address?: string
    city?: string
    province?: string
    lat?: number
    lng?: number
    supplier?: any | null
    buyer?: any | null
    sessionPrefix?: string
  }
}
