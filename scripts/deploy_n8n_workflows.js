const fetch = require('node-fetch');
// Use native fetch if node-fetch is not available (Node 18+)
const _fetch = typeof fetch !== 'undefined' ? fetch : globalThis.fetch;

const N8N_URL = 'https://n8n-5s3f.onrender.com';
const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w';

const workflows = [
  {
    name: 'ONOA WhatsApp Auth - Inverted Flow',
    active: true,
    nodes: [
      {
        parameters: {
          httpMethod: 'POST',
          path: 'whatsapp-webhook',
          options: {}
        },
        name: 'WhatsApp Webhook',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 1,
        position: [250, 300]
      },
      {
        parameters: {
          conditions: {
            string: [
              {
                value1: '={{$json.body.message}}',
                operation: 'startsWith',
                value2: 'ONOA-'
              }
            ]
          }
        },
        name: 'Is Auth Code?',
        type: 'n8n-nodes-base.if',
        typeVersion: 1,
        position: [450, 300]
      },
      {
        parameters: {
          url: 'https://api.supabase.com/v1/graphql', // This would be the actual supabase URL
          method: 'PATCH',
          authentication: 'headerAuth',
          sendBody: true,
          bodyParameters: {
            parameters: [
              {
                name: 'status',
                value: 'verified'
              }
            ]
          },
          options: {}
        },
        name: 'Supabase Update',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 1,
        position: [650, 200]
      }
    ],
    connections: {
      'WhatsApp Webhook': {
        main: [
          [
            {
              node: 'Is Auth Code?',
              type: 'main',
              index: 0
            }
          ]
        ]
      },
      'Is Auth Code?': {
        main: [
          [
            {
              node: 'Supabase Update',
              type: 'main',
              index: 0
            }
          ]
        ]
      }
    }
  },
  {
    name: 'CXGenie Event Handler',
    active: true,
    nodes: [
      {
        parameters: {
          httpMethod: 'POST',
          path: 'cxgenie-webhook',
          options: {}
        },
        name: 'CXGenie Webhook',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 1,
        position: [250, 300]
      },
      {
        parameters: {
          conditions: {
            string: [
              {
                value1: '={{$json.body.event}}',
                value2: 'no_answer'
              }
            ]
          }
        },
        name: 'Is No Answer?',
        type: 'n8n-nodes-base.if',
        typeVersion: 1,
        position: [450, 300]
      }
    ],
    connections: {
      'CXGenie Webhook': {
        main: [
          [
            {
              node: 'Is No Answer?',
              type: 'main',
              index: 0
            }
          ]
        ]
      }
    }
  }
];

async function deployWorkflows() {
  for (const wf of workflows) {
    try {
      console.log(`Deploying workflow: ${wf.name}...`);
      const response = await _fetch(`${N8N_URL}/api/v1/workflows`, {
        method: 'POST',
        headers: {
          'X-N8N-API-KEY': API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(wf)
      });
      
      const data = await response.json();
      if (response.ok) {
        console.log(`✅ Successfully created: ${wf.name} (ID: ${data.id})`);
      } else {
        console.error(`❌ Failed to create: ${wf.name}`, data);
      }
    } catch (error) {
      console.error(`❌ Request failed for ${wf.name}:`, error.message);
    }
  }
}

deployWorkflows();
