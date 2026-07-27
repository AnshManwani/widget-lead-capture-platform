async function run() {
  const widgetId = 'c1fba00cf6c3b7a293d046346';
  
  const res = await fetch('http://localhost:3000/api/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      widgetId: widgetId,
      fields: { name: 'Test', message: 'no email here' }
    })
  });
  
  const status = res.status;
  const body = await res.text();
  console.log('Test using Widget ID from logs:', widgetId);
  console.log('Status Code:', status);
  console.log('Response Body:', body);
}

run();
