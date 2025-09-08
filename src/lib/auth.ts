import { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from '@/lib/prisma'
import * as bcrypt from 'bcryptjs'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  userType: z.enum(['BUYER', 'SUPPLIER', 'ADMIN']).optional(),
})

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        userType: { label: 'User Type', type: 'text' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Missing credentials')
        }

        const { email, password, userType } = loginSchema.parse(credentials)

        const user = await prisma.user.findUnique({
          where: { email },
          include: {
            supplier: true,
            buyer: true,
          }
        })

        if (!user || !user.hashedPassword) {
          throw new Error('Invalid credentials')
        }

        // Check if user has the required role for the login type
        if (userType && user.role !== userType) {
          throw new Error(`This account is registered as ${user.role}, not ${userType}`)
        }

        const isPasswordValid = await bcrypt.compare(password, user.hashedPassword)

        if (!isPasswordValid) {
          throw new Error('Invalid credentials')
        }

        // Update last active timestamp
        await prisma.user.update({
          where: { id: user.id },
          data: { lastActive: new Date() }
        })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.image,
          phone: user.phone,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          businessName: user.businessName,
          address: user.address,
          city: user.city,
          province: user.province,
          lat: user.lat,
          lng: user.lng,
          supplier: user.supplier,
          buyer: user.buyer,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          lastActive: user.lastActive,
          sessionPrefix: userType || user.role, // Add session prefix
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.phone = user.phone || undefined
        token.emailVerified = user.emailVerified || undefined
        token.phoneVerified = user.phoneVerified || undefined
        token.businessName = user.businessName || undefined
        token.address = user.address || undefined
        token.city = user.city || undefined
        token.province = user.province || undefined
        token.lat = user.lat || undefined
        token.lng = user.lng || undefined
        token.supplier = user.supplier
        token.buyer = user.buyer
        token.sessionPrefix = (user as any).sessionPrefix || user.role
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.role = token.role as any
        session.user.phone = token.phone as string
        session.user.emailVerified = token.emailVerified as Date
        session.user.phoneVerified = token.phoneVerified as Date
        session.user.businessName = token.businessName as string
        session.user.address = token.address as string
        session.user.city = token.city as string
        session.user.province = token.province as string
        session.user.lat = token.lat as number
        session.user.lng = token.lng as number
        session.user.supplier = token.supplier as any
        session.user.buyer = token.buyer as any
        session.user.sessionPrefix = token.sessionPrefix as string
      }
      return session
    },
  },
  pages: {
    signIn: '/auth/signin',
  },
  secret: process.env.NEXTAUTH_SECRET,
}
