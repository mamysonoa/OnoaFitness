import fs from 'fs';
import path from 'path';

const API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w";
const URL = "https://n8n-5s3f.onrender.com/api/v1/workflows";

async function pushWorkflows() {
  const dir = "n8n-workflows";
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const filePath = path.join(dir, file);
    let data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    if (!data.settings) {
      data.settings = {};
    }

    // Save back to file to ensure it is valid next time
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

    const res = await fetch(URL, {
      method: 'POST',
      headers: {
        'X-N8N-API-KEY': API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    const result = await res.json();
    if (res.ok) {
      console.log(`✅ Uploaded ${file} successfully (ID: ${result.id})`);
    } else {
      console.error(`❌ Failed to upload ${file}:`, result);
    }
  }
}

pushWorkflows().catch(console.error);
