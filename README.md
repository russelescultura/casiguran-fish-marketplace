# Casiguran Fish Marketplace

A modern, real-time fish marketplace connecting suppliers and buyers in Casiguran, Sorsogon. Built with Next.js, React, TypeScript, and MySQL, featuring interactive maps, live inventory tracking, and direct communication between users.

## Problems This Project Solves

### Traditional Fish Trading Challenges
- **Information Asymmetry**: Buyers and suppliers had no centralized platform to discover each other
- **Freshness Uncertainty**: No reliable way to track fish harvest time and freshness status
- **Geographic Barriers**: Limited visibility of suppliers beyond immediate local area
- **Price Discovery**: Inefficient pricing due to lack of market transparency
- **Communication Gaps**: No direct communication channel between buyers and suppliers
- **Inventory Management**: Manual tracking leading to waste and lost sales
- **Trust Issues**: No reputation system or verification process for suppliers
- **Mobile Accessibility**: Limited mobile-friendly tools for on-the-go trading

### Supply Chain Inefficiencies
- **Real-time Updates**: Live inventory prevents overselling and stockouts
- **Location Optimization**: Interactive maps help buyers find nearest suppliers
- **Order Management**: Streamlined order flow from request to completion
- **Multi-role Support**: Users can operate as both buyers and suppliers simultaneously

## Challenges Overcome

### Technical Challenges
- **Real-time Synchronization**: Implemented Socket.IO for live updates across all connected clients
- **Freshness Tracking**: Built automatic expiry calculation system with visual indicators
- **Geolocation Services**: Integrated Leaflet maps with clustering for performance optimization
- **Multi-session Authentication**: Developed system allowing simultaneous login as different user types
- **Image Management**: Cloudinary integration for efficient photo uploads and storage
- **Mobile Responsiveness**: Mobile-first design with touch-friendly interfaces

### Business Logic Challenges
- **Role-based Access Control**: Complex permission system for BUYER, SUPPLIER, and ADMIN roles
- **Order State Management**: Complete order lifecycle from REQUESTED to COMPLETED
- **Inventory Tracking**: Real-time stock updates with automatic status changes (AVAILABLE → LOW_STOCK → SOLD_OUT → EXPIRED)
- **Distance Calculations**: Haversine formula implementation for accurate distance-based features
- **Notification System**: Real-time notifications for orders, messages, and system updates

### User Experience Challenges
- **Intuitive Navigation**: Clean, modern UI following FRONNT design principles
- **Performance Optimization**: Efficient data loading and caching strategies
- **Accessibility**: Mobile-first approach with consistent styling across all pages

## 🐟 Features (Implemented)

### Core
- **Authentication (Credentials)**: Sign in/up via `/auth/signin` and `/auth/signup` backed by NextAuth.
- **Role-based access**: BUYER, SUPPLIER, ADMIN routes and UI sections.
- **Listings**:
  - Browse listings `/listings` and view details `/listings/[id]`.
  - Supplier create/edit listings `/supplier/listings/new`, `/supplier/listings/[id]/edit`.
  - Images served from `public/uploads`.
- **Orders**:
  - Buyer creates orders `/orders/new`, views `/orders`, details `/orders/[id]`.
  - Supplier views and manages orders `/supplier/orders`.
- **Messages (Buyer ↔ Supplier)**: In-app messaging `/messages` plus API under `/api/*/messages`.
- **Ratings**: Rate suppliers via `/ratings` and `/api/ratings`.
- **Notifications**: In-app notifications (`/notifications`, `/api/notifications`).
- **Profiles**: View and update profile `/profile` with `/api/user/profile` and supplier profile APIs.
- **Interactive Map**: Leaflet map `/map` showing supplier locations.
- **Real-time**: Socket.IO server `/api/socketio` for live updates.

### Supplier
- Manage listings (create, update, view) under `/supplier/listings`.
- View dashboard KPIs `/supplier/dashboard`.
- Handle orders `/supplier/orders`.
- Messaging endpoints under `/api/supplier/messages`.

### Buyer
- Browse/search listings `/listings` and buyer tailored endpoints `/api/listings/buyer`.
- Place and track orders `/orders`, `/orders/new`.
- Messaging endpoints under `/api/buyer/messages`.

### Admin
- Admin pages: `/admin`, `/admin/users`, `/admin/suppliers`, `/admin/reports`.
- Species API available at `/api/species`.

## 🛠 Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: MySQL
- **Authentication**: NextAuth.js with Credentials provider
- **Real-time**: Socket.IO for live updates
- **Maps**: React-Leaflet + Leaflet
- **Forms**: React Hook Form + Zod validation
- **State Management**: Zustand
- **Date Handling**: Day.js

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- MySQL 8.0+
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd casiguran-fish-marketplace
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   Create a `.env.local` file in the root directory:
   ```env
   # Database
   DATABASE_URL="mysql://username:password@localhost:3306/casiguran_fish_db"

   # NextAuth
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret-key-change-this-in-production"

   # Cloudinary (for image uploads)
   CLOUDINARY_CLOUD_NAME="your-cloud-name"
   CLOUDINARY_API_KEY="your-api-key"
   CLOUDINARY_API_SECRET="your-api-secret"

   # Optional: Google Maps API (for geocoding)
   GOOGLE_MAPS_API_KEY="your-google-maps-api-key"
   ```

4. **Setup the database**
   ```bash
   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push

   # Seed the database with sample data
   npm run db:seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📊 Database Schema

The application uses a comprehensive MySQL schema with the following key models:

- **Users**: Core user accounts with role-based access (BUYER, SUPPLIER, ADMIN)
- **Suppliers**: Extended supplier profiles with location and business details
- **Buyers**: Buyer profiles with business information
- **Species**: Fish species taxonomy (Bangus, Tilapia, Galunggong, etc.)
- **Listings**: Fish listings with pricing, stock, and freshness tracking
- **Orders**: Complete order lifecycle management
- **Messages**: Real-time messaging system
- **Reviews**: Rating and review system
- **Favorites**: User favorites and saved searches

## 🔐 Authentication & Authorization

### User Roles
- **BUYER**: Can browse listings, place orders, and communicate with suppliers
- **SUPPLIER**: Can create listings, manage inventory, and fulfill orders
- **ADMIN**: Full platform management and moderation capabilities

### Default Accounts (from seed data)
- **Admin**: admin@casiguranfish.com / admin123
- **Supplier**: juan.reyes@email.com / supplier123
- **Buyer**: restaurant@email.coms / buyer123

## 📱 API Endpoints

### Authentication
- `POST /api/auth/signin` - User login
- `POST /api/auth/signup` - User registration
- `GET /api/auth/session` - Get current session

### Listings
- `GET /api/listings` - Get listings with filters
- `POST /api/listings` - Create new listing (SUPPLIER)
- `PATCH /api/listings/:id` - Update listing (SUPPLIER)
- `DELETE /api/listings/:id` - Delete listing (SUPPLIER)

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create new order (BUYER)
- `PATCH /api/orders/:id` - Update order status

### Real-time Events (Socket.IO)
- `listing:new` - New listing created
- `listing:update` - Listing updated (stock, price, status)
- `order:new` - New order placed
- `order:update` - Order status changed
- `chat:message` - New chat message

## 🗺 Map Features

The interactive map is built with React-Leaflet and includes:

- **Marker Clustering**: Groups nearby suppliers for better performance
- **Live Updates**: Real-time marker updates as suppliers come online/offline
- **Popup Details**: Supplier info, available fish, and quick actions
- **Geosearch**: Search by barangay/city with autocomplete
- **Distance Calculation**: Show distance from user location
- **Responsive Design**: Optimized for mobile touch interfaces

## 🔧 Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build production bundle
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema to database
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio

### Project Structure
```
src/
├── app/                 # Next.js App Router pages
│   ├── (auth)/         # Authentication pages
│   ├── admin/          # Admin dashboard
│   ├── api/            # API routes
│   ├── map/            # Map page
│   └── supplier/       # Supplier dashboard
├── components/         # Reusable components
│   ├── ui/            # Base UI components
│   ├── map/           # Map-related components
│   └── forms/         # Form components
├── lib/               # Utility libraries
├── hooks/             # Custom React hooks
├── store/             # Zustand state management
└── types/             # TypeScript type definitions
```

## 🌟 Key Features Implementation

### Real-time Updates
- Socket.IO integration for live inventory and order updates
- Optimistic UI updates for better user experience
- Real-time chat with typing indicators

### Freshness Tracking
- Automatic expiry calculation based on harvest time
- Visual freshness indicators (Fresh ≤ 6h, ≤ 24h, etc.)
- Auto-status updates (AVAILABLE → LOW_STOCK → SOLD_OUT → EXPIRED)

### Geolocation Features
- Haversine formula for distance calculation
- Location-based search and filtering
- Delivery fee estimation based on distance

### Mobile Optimization
- Touch-friendly map controls
- Responsive design with mobile-first approach

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Open an issue on GitHub
- Contact the development team
- Check the documentation

## 🎯 Roadmap

### Version 1.0 (Current)
- [x] Core marketplace functionality
- [x] Interactive map with clustering
- [x] Real-time updates
- [x] Order management
- [x] User authentication and profiles

### Version 1.5 (Planned)
- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Bulk upload for suppliers
- [ ] Multi-language support (EN/Filipino)
- [ ] Payment gateway integration
- [ ] SMS notifications

### Version 2.0 (Future)
- [ ] AI-powered price recommendations
- [ ] Weather integration for fishing forecasts
- [ ] Marketplace expansion to other regions
- [ ] Advanced logistics management
- [ ] Blockchain-based supply chain tracking

---

Built with ❤️ for the fishing community in Casiguran, Sorsogon
