const { PrismaClient } = require('./generated/prisma/client.js');
const { PrismaLibSQL } = require('@prisma/adapter-libsql');

const adapter = new PrismaLibSQL({ url: 'file:./prisma/dev.db' });
const prisma = new PrismaClient({ adapter });

async function run() {
  const w = await prisma.widget.findFirst({ where: { name: 'Contact Popover' } });
  if (w) {
    console.log('Widget ID:', w.id);
  } else {
    console.log('Not found');
  }
  
  if (w) {
    const res = await fetch('http://localhost:3000/api/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        widgetId: w.id,
        fields: { name: 'Test', message: 'no email here' }
      })
    });
    
    const status = res.status;
    const body = await res.text();
    console.log('Status Code:', status);
    console.log('Response Body:', body);
  }

  await prisma.$disconnect();
}

run();
