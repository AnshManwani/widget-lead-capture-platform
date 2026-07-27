/**
 * Database seeder — creates demo tenant and widgets.
 * Uses @libsql/client directly to avoid ESM import issues with tsx.
 */
const { createClient } = require('@libsql/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

function cuid() {
  return 'c' + crypto.randomBytes(12).toString('hex').slice(0, 24);
}

async function seed() {
  const db = createClient({ url: 'file:./dev.db' });

  console.log('🌱 Seeding database...\n');

  // 1. Create demo tenant
  const tenantId = cuid();
  const apiKey = cuid();
  const password = await bcrypt.hash('password123', 12);

  // Check if demo tenant exists
  const existing = await db.execute({
    sql: 'SELECT id FROM Tenant WHERE email = ?',
    args: ['demo@example.com'],
  });

  let actualTenantId = tenantId;

  if (existing.rows.length > 0) {
    actualTenantId = existing.rows[0].id;
    console.log(`✓ Tenant already exists (${actualTenantId})`);
  } else {
    await db.execute({
      sql: 'INSERT INTO Tenant (id, name, email, password, apiKey, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      args: [tenantId, 'Demo Company', 'demo@example.com', password, apiKey, new Date().toISOString()],
    });
    console.log(`✓ Tenant: Demo Company (demo@example.com)`);
    console.log(`  API Key: ${apiKey}`);
  }

  // 2. Create popover widget
  const popoverId = cuid();
  const now = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO Widget (id, tenantId, type, name, config, targetingRules, version, createdAt, updatedAt) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      popoverId,
      actualTenantId,
      'popover',
      'Contact Popover',
      JSON.stringify({
        headline: 'Get in Touch',
        description: "We'd love to hear from you. Drop us a message!",
        buttonText: 'Send Message',
        successMessage: "Thanks! We'll get back to you soon.",
        fields: [
          { name: 'email', type: 'email', label: 'Email', required: true, placeholder: 'you@company.com' },
          { name: 'name', type: 'text', label: 'Name', required: true, placeholder: 'Your name' },
          { name: 'message', type: 'text', label: 'Message', required: false, placeholder: 'How can we help?' },
        ],
        colors: { primary: '#6366f1', background: '#1e1b4b', text: '#ffffff' },
      }),
      JSON.stringify({ domains: ['*'], deviceTypes: ['desktop', 'mobile'] }),
      1,
      now,
      now,
    ],
  });
  console.log(`✓ Widget: Contact Popover (${popoverId})`);

  // 3. Create signup widget
  const signupId = cuid();

  await db.execute({
    sql: `INSERT INTO Widget (id, tenantId, type, name, config, targetingRules, version, createdAt, updatedAt) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      signupId,
      actualTenantId,
      'signup',
      'Newsletter Signup',
      JSON.stringify({
        headline: 'Stay Updated',
        description: 'Get the latest news and updates delivered to your inbox.',
        buttonText: 'Subscribe',
        successMessage: "You're subscribed! 🎉",
        fields: [
          { name: 'email', type: 'email', label: 'Email', required: true, placeholder: 'you@email.com' },
        ],
        colors: { primary: '#8b5cf6', background: '#1a1a2e', text: '#e8e8f0' },
      }),
      null,
      1,
      now,
      now,
    ],
  });
  console.log(`✓ Widget: Newsletter Signup (${signupId})`);

  console.log('\n📋 Embed snippets:\n');
  console.log(`  Popover: <script src="http://localhost:3000/widget.js" data-widget-id="${popoverId}" async></script>`);
  console.log(`  Signup:  <script src="http://localhost:3000/widget.js" data-widget-id="${signupId}" async></script>`);

  console.log('\n✨ Seed complete!');
  console.log(`\n   Replace WIDGET_ID in demo/customer-site.html with: ${popoverId}\n`);

  // Also update the demo HTML automatically
  const fs = require('fs');
  const path = require('path');
  const demoPath = path.join(__dirname, '..', 'demo', 'customer-site.html');
  if (fs.existsSync(demoPath)) {
    let html = fs.readFileSync(demoPath, 'utf-8');
    html = html.replace(/data-widget-id="[^"]*"/, `data-widget-id="${popoverId}"`);
    fs.writeFileSync(demoPath, html, 'utf-8');
    console.log(`   ✓ Auto-updated demo/customer-site.html with widget ID\n`);
  }

  db.close();
}

seed().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
