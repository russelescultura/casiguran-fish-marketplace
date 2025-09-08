'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Fish, MapPin, Users, Clock, Shield, Smartphone, ArrowRight, Zap, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function LandingPage() {
  const [currentSlide, setCurrentSlide] = useState(0)
  
  const slides = [
    {
      id: 1,
      title: "Fresh Fish Trading",
      subtitle: "Connect directly with local fishermen",
      image: "/images/wdaa.jpg",
      bgColor: "from-black-600 to-black-600"
      
    },
    {
      id: 2,
      title: "Real-time Updates",
      subtitle: "Live inventory and instant communication",
      image: "/images/Chief.jpg",
      
    },
    {
      id: 3,
      title: "Interactive Maps",
      subtitle: "Find suppliers near you with smart clustering",
      image: "/images/wda.jpg",
    
    }
  ]

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [slides.length])

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)
  }

  const handleFeatureClick = (featureId: number) => {
    // Add click animation and functionality
    console.log(`Feature ${featureId} clicked`)
    // You can add navigation or modal opening logic here
  }

  return (
    <div className="min-h-screen bg-white scroll-smooth" style={{ scrollBehavior: 'smooth' }}>
      {/* Navigation */}
      <nav className="bg-white/95 backdrop-blur-sm border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                {/* Official Casiguran Logo */}
                <div className="w-10 h-10 relative">
                  <Image
                    src="/images/casiguran logo.png"
                    alt="Municipality of Casiguran Sorsogon"
                    width={40}
                    height={40}
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-bold text-gray-900">
                    FishMart
                  </span>
                  <span className="text-xs font-medium text-gray-600 -mt-1">
                    Casiguran, Sorsogon
              </span>
            </div>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Link href="/auth/signin">
                <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button size="sm" className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section - Image Slides */}
      <section className="relative h-96 sm:h-[500px] overflow-hidden scroll-mt-20">
        {/* Slide Container */}
        <div className="relative w-full h-full">
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ${
                index === currentSlide ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {/* Background Image */}
              <div className="absolute inset-0">
                <Image
                  src={slide.image}
                  alt={slide.title}
                  fill
                  className="object-cover"
                  priority={index === 0}
                />
                <div className="absolute inset-0 bg-black opacity-50"></div>
                <div className={`absolute inset-0 bg-gradient-to-r ${slide.bgColor} opacity-60`}></div>
              </div>
              
              {/* Content Overlay */}
              <div className="relative z-10 h-full flex items-center">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                  <div className="max-w-2xl">
                    {/* Logo */}
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 relative mr-3">
                        <Image
                          src="/images/casiguran logo.png"
                          alt="Municipality of Casiguran Sorsogon"
                          width={48}
                          height={48}
                          className="w-12 h-12 object-contain"
                        />
                      </div>
                      <div className="text-white">
                        <div className="text-lg font-bold">FishMart</div>
                        <div className="text-xs opacity-90">Casiguran, Sorsogon</div>
                      </div>
                    </div>
                    
                    {/* Title */}
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
                      {slide.title}
            </h1>
                    
                    {/* Subtitle */}
                    <p className="text-lg sm:text-xl text-white/90 mb-6">
                      {slide.subtitle}
                    </p>
                    
                    {/* CTA Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/auth/signup?role=supplier">
                        <Button size="lg" className="w-full sm:w-auto bg-white text-gray-900 hover:bg-gray-100 px-6 py-3 shadow-lg hover:shadow-xl transition-all duration-300 font-semibold">
                          Start Selling Fish
                          <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link href="/auth/signup?role=buyer">
                        <Button size="lg" variant="outline" className="w-full sm:w-auto text-white border-2 border-white hover:bg-white hover:text-gray-900 px-6 py-3 shadow-lg hover:shadow-xl transition-all duration-300 font-semibold backdrop-blur-sm bg-white/10">
                          Find Fresh Fish
                </Button>
              </Link>
            </div>
          </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Navigation Arrows */}
        <button
          onClick={prevSlide}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={nextSlide}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
        
        {/* Slide Indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex space-x-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-colors ${
                index === currentSlide ? 'bg-white' : 'bg-white/50'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 sm:py-20 bg-gradient-to-br from-blue-50 via-blue-100 to-blue-200 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 animate-fade-in-up">
              <span className="inline-block animate-slide-in-left delay-100">Everything You Need for</span>
              <span className="block text-blue-600 animate-slide-in-right delay-200">Modern Fish Trading</span>
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto animate-fade-in-up delay-300">
              Built specifically for the fishing community with cutting-edge technology 
              and local expertise.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Feature 1 */}
            <div 
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group active:scale-95"
              onClick={() => handleFeatureClick(1)}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <MapPin className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors duration-300">
                Interactive Map
              </h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Find suppliers near you with our live map showing available fish, 
                prices, and real-time stock levels with smart clustering.
              </p>
            </div>

            {/* Feature 2 */}
            <div 
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group active:scale-95"
              onClick={() => handleFeatureClick(2)}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Clock className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 group-hover:text-green-600 transition-colors duration-300">
                Real-time Updates
              </h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Get instant notifications for new listings, price changes, and stock 
                updates with freshness indicators.
              </p>
            </div>

            {/* Feature 3 */}
            <div 
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group active:scale-95"
              onClick={() => handleFeatureClick(3)}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Users className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 group-hover:text-purple-600 transition-colors duration-300">
                Direct Communication
              </h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Chat directly with suppliers and buyers. Negotiate prices, 
                confirm orders, and coordinate deliveries seamlessly.
              </p>
            </div>

            {/* Feature 4 */}
            <div 
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group active:scale-95"
              onClick={() => handleFeatureClick(4)}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 group-hover:text-orange-600 transition-colors duration-300">
                Trust & Safety
              </h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Verified suppliers, rating system, and secure transactions. 
                Build trust in the community with transparent reviews.
              </p>
            </div>

            {/* Feature 5 */}
            <div 
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group active:scale-95"
              onClick={() => handleFeatureClick(5)}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Fish className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 group-hover:text-teal-600 transition-colors duration-300">
                Fresh Quality
              </h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Freshness tracking with harvest timestamps and automatic expiry. 
                Quality grades and detailed fish information.
              </p>
            </div>

            {/* Feature 6 */}
            <div 
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group active:scale-95"
              onClick={() => handleFeatureClick(6)}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-blue-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Smartphone className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors duration-300">
                Mobile First
              </h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Access the marketplace from any device. Perfect for use at the 
                dock, market, or on the go with offline capabilities.
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 sm:py-16 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
             {/* Brand */}
             <div className="space-y-4">
               <div className="flex items-center space-x-3">
                 <div className="w-10 h-10 relative">
                   <Image
                     src="/images/casiguran logo.png"
                     alt="Municipality of Casiguran Sorsogon"
                     width={40}
                     height={40}
                     className="w-10 h-10 object-contain"
                   />
                 </div>
                 <div className="flex flex-col">
                   <span className="text-lg font-bold text-white">FishMart</span>
                   <span className="text-xs text-gray-400 -mt-1">Casiguran, Sorsogon</span>
                 </div>
               </div>
               <p className="text-gray-400 text-sm">
                 Connecting the fishing community in Casiguran, Sorsogon with modern technology.
               </p>
             </div>

             {/* Support */}
             <div className="space-y-4">
               <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Support</h3>
               <ul className="space-y-2">
                 <li><Link href="/auth/signin" className="text-gray-400 hover:text-white text-sm">Sign In</Link></li>
                 <li><Link href="/auth/signup" className="text-gray-400 hover:text-white text-sm">Get Started</Link></li>
                 <li><span className="text-gray-400 text-sm">Help Center</span></li>
               </ul>
             </div>

             {/* Contact */}
             <div className="space-y-4">
               <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Contact</h3>
               <ul className="space-y-2">
                 <li><span className="text-gray-400 text-sm">Casiguran, Sorsogon</span></li>
                 <li><span className="text-gray-400 text-sm">Philippines</span></li>
                 <li><span className="text-gray-400 text-sm">fishmart@casiguran.com</span></li>
               </ul>
          </div>
        </div>

          <div className="border-t border-gray-800 pt-8">
            <div className="flex flex-col sm:flex-row justify-between items-center">
              <p className="text-gray-400 text-sm">
                © 2024 FishMart Casiguran. Supporting local fishermen in Sorsogon.
              </p>
              <div className="flex space-x-6 mt-4 sm:mt-0">
                <span className="text-gray-400 text-sm">Privacy Policy</span>
                <span className="text-gray-400 text-sm">Terms of Service</span>
            </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
