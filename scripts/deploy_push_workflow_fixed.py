import urllib.request
import json
import ssl

api_key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w'
url = 'https://n8n-5s3f.onrender.com/api/v1/workflows/9vqfLuMAVtJjIvyU' # Updating the existing workflow ID
ctx = ssl.create_default_context()

supabase_url = 'https://ihzvgrjqyyufrjtsiprb.supabase.co/rest/v1/push_subscriptions'
supabase_key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloenZncmpxeXl1ZnJqdHNpcHJiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTcwOTEwMCwiZXhwIjoyMDk1Mjg1MTAwfQ.xVlX1xGxvRNi5sYuVK6HZjfzN7_wSdx4G6zdltRN6yQ'

workflow_data = {
  "name": "Web Push Notifications (VAPID) & Self-Healing",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "push-trigger",
        "options": {}
      },
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [200, 300],
      "webhookId": "push-trigger"
    },
    {
      "parameters": {
        "method": "GET",
        "url": supabase_url,
        "sendQuery": True,
        "queryParameters": {
          "parameters": [
            {
              "name": "user_id",
              "value": "=eq.{{ $json.body.record.user_id }}"
            },
            {
              "name": "select",
              "value": "*"
            }
          ]
        },
        "sendHeaders": True,
        "headerParameters": {
          "parameters": [
            {
              "name": "apikey",
              "value": supabase_key
            },
            {
              "name": "Authorization",
              "value": f"Bearer {supabase_key}"
            }
          ]
        },
        "options": {}
      },
      "name": "Get Subscriptions",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [400, 300]
    },
    {
      "parameters": {
        "language": "javaScript",
        "jsCode": """const webpush = require('web-push');

const publicVapidKey = 'BGIPevCjbHRo3rX3Kj6HX07C4AzL3qmHCaYHrBByPy5vI8CoJLPzf8e3NpBmm5MLOSwHMAnrTXC1Krl952KlsqU';
const privateVapidKey = 'mWOp6Ls6SCAelCw0en6QE2oxi6paHttS0UAxavM_FwA';
const subject = 'mailto:contact@onoa-fitness.com';

webpush.setVapidDetails(subject, publicVapidKey, privateVapidKey);

const record = $('Webhook').item.json.body.record;
const payload = JSON.stringify({
  title: record.title || 'ONOA Fitness',
  body: record.message || 'Nouvelle alerte',
  icon: 'https://onoa-fitness.com/icon-192.png',
  url: '/'
});

const results = [];
const getSubsData = $('Get Subscriptions').first().json;
// HTTP Request node either returns an array or maps to multiple items
const subsArray = Array.isArray(getSubsData) ? getSubsData : $input.all().map(i => i.json);

for (const sub of subsArray) {
  if (!sub.endpoint) continue;
  const pushSubscription = {
    endpoint: sub.endpoint,
    keys: {
      p256dh: sub.p256dh,
      auth: sub.auth_key
    }
  };

  try {
    await webpush.sendNotification(pushSubscription, payload);
    results.push({ json: { success: true, endpoint: pushSubscription.endpoint } });
  } catch (error) {
    if (error.statusCode === 410 || error.statusCode === 404) {
      results.push({ 
        json: { 
          success: false, 
          error: 'Subscription expired',
          endpoint: pushSubscription.endpoint,
          action: 'DELETE_FROM_SUPABASE'
        } 
      });
    } else {
      results.push({ json: { success: false, error: error.message, endpoint: pushSubscription.endpoint } });
    }
  }
}

return results;"""
      },
      "name": "Send Web Push",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [600, 300]
    },
    {
      "parameters": {
        "dataType": "string",
        "value1": "={{ $json.action }}",
        "rules": {
          "rules": [
            {
              "value2": "DELETE_FROM_SUPABASE"
            }
          ]
        }
      },
      "name": "Check for 410 Errors",
      "type": "n8n-nodes-base.switch",
      "typeVersion": 1,
      "position": [800, 300]
    },
    {
      "parameters": {
        "method": "DELETE",
        "url": supabase_url,
        "sendQuery": True,
        "queryParameters": {
          "parameters": [
            {
              "name": "endpoint",
              "value": "=eq.{{ $json.endpoint }}"
            }
          ]
        },
        "sendHeaders": True,
        "headerParameters": {
          "parameters": [
            {
              "name": "apikey",
              "value": supabase_key
            },
            {
              "name": "Authorization",
              "value": f"Bearer {supabase_key}"
            }
          ]
        },
        "options": {}
      },
      "name": "Delete Expired Subscription",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.1,
      "position": [1000, 200]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Get Subscriptions",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Get Subscriptions": {
      "main": [
        [
          {
            "node": "Send Web Push",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Send Web Push": {
      "main": [
        [
          {
            "node": "Check for 410 Errors",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Check for 410 Errors": {
      "main": [
        [
          {
            "node": "Delete Expired Subscription",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  },
  "settings": {}
}

req = urllib.request.Request(url, data=json.dumps(workflow_data).encode('utf-8'), headers={'X-N8N-API-KEY': api_key, 'Content-Type': 'application/json', 'Accept': 'application/json'}, method='PUT')
try:
    res = urllib.request.urlopen(req, context=ctx)
    print("Success updating n8n workflow:")
    res_data = res.read().decode('utf-8')
    print(res_data)
    
    # Save the JSON to n8n-workflows folder
    with open('/Users/yvoa1708/antigravity/Ofitness-Onoa/n8n-workflows/09-web-push-vapid.json', 'w') as f:
        f.write(res_data)
        
except urllib.error.HTTPError as e:
    print('HTTP Error:', e.code)
    print(e.read().decode('utf-8'))
except Exception as e:
    print('Error deploying:', e)
