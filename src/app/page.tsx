import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import LandingPage from '@/components/landing-page'

export default async function HomePage() {
  const session = await getServerSession(authOptions)
  
  // If user is logged in, redirect to appropriate dashboard
  if (session?.user) {
    switch (session.user.role) {
      case 'ADMIN':
        redirect('/admin')
      case 'SUPPLIER':
        redirect('/supplier/dashboard')
      case 'BUYER':
        redirect('/buyer/dashboard')
      default:
        redirect('/buyer/dashboard')
    }
  }

  // Show landing page for non-authenticated users
  return <LandingPage />
}
