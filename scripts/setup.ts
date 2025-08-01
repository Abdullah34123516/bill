import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  try {
    // Check if ISP owner already exists
    const existingOwner = await prisma.user.findFirst({
      where: {
        role: 'ISP_OWNER'
      }
    });

    if (existingOwner) {
      console.log('✅ ISP owner already exists:', existingOwner.email);
      return;
    }

    // Hash password for default ISP owner
    const hashedPassword = await bcrypt.hash('admin123', 12);

    // Create default ISP owner
    const ispOwner = await prisma.user.create({
      data: {
        email: 'admin@isp.com',
        name: 'ISP Administrator',
        password: hashedPassword,
        role: 'ISP_OWNER',
      }
    });

    console.log('✅ Default ISP owner created:');
    console.log('   Email: admin@isp.com');
    console.log('   Password: admin123');
    console.log('   Name: ISP Administrator');
    console.log('   Role: ISP_OWNER');

    // Create a sample router for the ISP owner
    const router = await prisma.router.create({
      data: {
        name: 'Main Router',
        host: '192.168.1.1',
        port: 8728,
        username: 'admin',
        password: 'password',
        isActive: true,
        ownerId: ispOwner.id,
      }
    });

    console.log('✅ Sample router created:');
    console.log('   Name: Main Router');
    console.log('   Host: 192.168.1.1');
    console.log('   Port: 8728');

    // Create sample internet plans
    const plans = await Promise.all([
      prisma.plan.create({
        data: {
          name: 'Basic Plan',
          description: 'Basic internet package for home users',
          downloadSpeed: 10,
          uploadSpeed: 5,
          price: 19.99,
          billingCycle: 'MONTHLY',
          isActive: true,
        }
      }),
      prisma.plan.create({
        data: {
          name: 'Standard Plan',
          description: 'Standard internet package for small businesses',
          downloadSpeed: 50,
          uploadSpeed: 25,
          price: 49.99,
          billingCycle: 'MONTHLY',
          isActive: true,
        }
      }),
      prisma.plan.create({
        data: {
          name: 'Premium Plan',
          description: 'Premium internet package for large businesses',
          downloadSpeed: 100,
          uploadSpeed: 50,
          price: 99.99,
          billingCycle: 'MONTHLY',
          isActive: true,
        }
      })
    ]);

    console.log('✅ Sample plans created:');
    plans.forEach((plan, index) => {
      console.log(`   ${index + 1}. ${plan.name} - $${plan.price}/month`);
    });

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\nYou can now log in with:');
    console.log('   Email: admin@isp.com');
    console.log('   Password: admin123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });