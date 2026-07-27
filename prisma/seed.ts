import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaLibSQL } from '@prisma/adapter-libsql';
import bcrypt from 'bcryptjs';

const adapter = new PrismaLibSQL({
  url: process.env.DATABASE_URL || 'file:./prisma/dev.db',
});

const prisma = new PrismaClient({ adapter });

async function seed() {
  console.log('🌱 Seeding database...\n');

  // 1. Create demo tenant
  const password = await bcrypt.hash('password123', 12);
  const tenant = await prisma.tenant.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      name: 'Demo Company',
      email: 'demo@example.com',
      password,
    },
  });
  console.log(`✓ Tenant: ${tenant.name} (${tenant.email})`);
  console.log(`  API Key: ${tenant.apiKey}`);

  // 2. Create demo widgets
  const popoverWidget = await prisma.widget.create({
    data: {
      tenantId: tenant.id,
      type: 'popover',
      name: 'Contact Popover',
      config: JSON.stringify({
        headline: 'Get in Touch',
        description: 'We\'d love to hear from you. Drop us a message!',
        buttonText: 'Send Message',
        successMessage: 'Thanks! We\'ll get back to you soon.',
        fields: [
          { name: 'email', type: 'email', label: 'Email', required: true, placeholder: 'you@company.com' },
          { name: 'name', type: 'text', label: 'Name', required: true, placeholder: 'Your name' },
          { name: 'message', type: 'text', label: 'Message', required: false, placeholder: 'How can we help?' },
        ],
        colors: { primary: '#6366f1', background: '#1e1b4b', text: '#ffffff' },
      }),
      targetingRules: JSON.stringify({ domains: ['*'], deviceTypes: ['desktop', 'mobile'] }),
    },
  });
  console.log(`✓ Widget: ${popoverWidget.name} (${popoverWidget.id})`);

  const signupWidget = await prisma.widget.create({
    data: {
      tenantId: tenant.id,
      type: 'signup',
      name: 'Newsletter Signup',
      config: JSON.stringify({
        headline: 'Stay Updated',
        description: 'Get the latest news and updates delivered to your inbox.',
        buttonText: 'Subscribe',
        successMessage: 'You\'re subscribed! 🎉',
        fields: [
          { name: 'email', type: 'email', label: 'Email', required: true, placeholder: 'you@email.com' },
        ],
        colors: { primary: '#8b5cf6', background: '#1a1a2e', text: '#e8e8f0' },
      }),
    },
  });
  console.log(`✓ Widget: ${signupWidget.name} (${signupWidget.id})`);

  console.log('\n📋 Embed snippets:\n');
  console.log(`  Popover: <script src="http://localhost:3000/widget.js" data-widget-id="${popoverWidget.id}" async></script>`);
  console.log(`  Signup:  <script src="http://localhost:3000/widget.js" data-widget-id="${signupWidget.id}" async></script>`);

  console.log('\n✨ Seed complete! Use the popover widget ID in demo/customer-site.html');
  console.log(`\n   Replace WIDGET_ID with: ${popoverWidget.id}\n`);
}

seed()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
