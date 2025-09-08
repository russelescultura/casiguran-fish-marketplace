import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create fish species
  const species = [
    { name: 'Bangus (Milkfish)', slug: 'bangus', nameLocal: 'Bangus', nameScientific: 'Chanos chanos' },
    { name: 'Tilapia', slug: 'tilapia', nameLocal: 'Tilapia', nameScientific: 'Oreochromis niloticus' },
    { name: 'Galunggong (Round Scad)', slug: 'galunggong', nameLocal: 'Galunggong', nameScientific: 'Decapterus macrosoma' },
    { name: 'Tamban (Sardines)', slug: 'tamban', nameLocal: 'Tamban', nameScientific: 'Sardinella lemuru' },
    { name: 'Tuna', slug: 'tuna', nameLocal: 'Tuna', nameScientific: 'Thunnus albacares' },
    { name: 'Mackerel', slug: 'mackerel', nameLocal: 'Hasa-hasa', nameScientific: 'Rastrelliger kanagurta' },
    { name: 'Pompano', slug: 'pompano', nameLocal: 'Pampano', nameScientific: 'Trachinotus blochii' },
    { name: 'Red Snapper', slug: 'red-snapper', nameLocal: 'Maya-maya', nameScientific: 'Lutjanus campechanus' },
    { name: 'Grouper', slug: 'grouper', nameLocal: 'Lapu-lapu', nameScientific: 'Epinephelus sp.' }
  ]

  for (const spec of species) {
    await prisma.species.upsert({
      where: { slug: spec.slug },
      update: {},
      create: spec
    })
  }

  // Create test users
  const hashedPassword = await bcrypt.hash('password123', 12)

  // Create test buyer
  const buyerUser = await prisma.user.upsert({
    where: { email: 'buyer@test.com' },
    update: {},
    create: {
      email: 'buyer@test.com',
      name: 'Test Buyer',
      phone: '09123456789',
      role: 'BUYER',
      hashedPassword,
      emailVerified: new Date(),
      phoneVerified: new Date(),
      businessName: 'Test Buyer Business',
      address: '123 Test Street, Casiguran',
      city: 'Casiguran',
      province: 'Sorsogon'
    }
  })

  // Create buyer profile
  await prisma.buyer.upsert({
    where: { userId: buyerUser.id },
    update: {},
    create: {
      userId: buyerUser.id,
      businessName: 'Test Buyer Business',
      address: '123 Test Street, Casiguran'
    }
  })

  // Create test supplier
  const supplierUser = await prisma.user.upsert({
    where: { email: 'supplier@test.com' },
    update: {},
    create: {
      email: 'supplier@test.com',
      name: 'Test Supplier',
      phone: '09123456788',
      role: 'SUPPLIER',
      hashedPassword,
      emailVerified: new Date(),
      phoneVerified: new Date(),
      businessName: 'Test Supplier Business',
      address: '456 Supplier Street, Casiguran',
      city: 'Casiguran',
      province: 'Sorsogon'
    }
  })

  // Create supplier profile
  await prisma.supplier.upsert({
    where: { userId: supplierUser.id },
    update: {},
    create: {
      userId: supplierUser.id,
      address: '456 Supplier Street, Casiguran',
      lat: 12.8797,
      lng: 124.0084,
      city: 'Casiguran',
      province: 'Sorsogon',
      barangay: 'Test Barangay'
    }
  })

  // Create admin user
  await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {
      email: 'admin@test.com',
      name: 'Test Admin',
      phone: '09123456787',
      role: 'ADMIN',
      hashedPassword,
      emailVerified: new Date(),
      phoneVerified: new Date(),
      businessName: 'FishMart Admin',
      address: '789 Admin Street, Casiguran',
      city: 'Casiguran',
      province: 'Sorsogon'
    }
  })

  console.log('✅ Database seeded successfully')
  console.log('📧 Test accounts created:')
  console.log('   Buyer: buyer@test.com / password123')
  console.log('   Supplier: supplier@test.com / password123')
  console.log('   Admin: admin@test.com / password123')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
