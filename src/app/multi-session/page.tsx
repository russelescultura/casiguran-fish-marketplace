import MultiSessionLogin from '@/components/auth/multi-session-login'

export default function MultiSessionPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Multi-Session Authentication
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Test multiple user types simultaneously. You can now log in as a buyer, supplier, and admin 
            all at the same time, and switch between them without affecting other tabs or sessions.
          </p>
        </div>
        
        <MultiSessionLogin />
        
        <div className="mt-12 max-w-4xl mx-auto">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-blue-900 mb-4">
              How It Works
            </h2>
            <div className="space-y-3 text-blue-800">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                  1
                </div>
                <p>Login as one user type (e.g., Buyer) in the first tab</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                  2
                </div>
                <p>Open a new tab and login as another user type (e.g., Supplier)</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                  3
                </div>
                <p>Both sessions remain active independently - no more conflicts!</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                  4
                </div>
                <p>Switch between user types or logout individually without affecting others</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
