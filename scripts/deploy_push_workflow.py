import urllib.request
import json
import ssl

api_key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w'
url = 'https://n8n-5s3f.onrender.com/api/v1/workflows'
ctx = ssl.create_default_context()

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
        "operation": "getAll",
        "table": "push_subscriptions",
        "limit": 100,
        "filters": {
          "conditions": [
            {
              "keyName": "user_id",
              "condition": "eq",
              "keyValue": "={{ $json.body.record.user_id }}"
            }
          ]
        }
      },
      "name": "Get Subscriptions",
      "type": "n8n-nodes-base.supabase",
      "typeVersion": 1,
      "position": [400, 300],
      "credentials": {
        "supabaseApi": {
          "id": "supabase-credential-id", 
          "name": "Supabase account"
        }
      }
    },
    {
      "parameters": {
        "language": "javaScript",
        "jsCode": "const webpush = require('web-push');\n\nconst publicVapidKey = 'BGIPevCjbHRo3rX3Kj6HX07C4AzL3qmHCaYHrBByPy5vI8CoJLPzf8e3NpBmm5MLOSwHMAnrTXC1Krl952KlsqU';\nconst privateVapidKey = 'mWOp6Ls6SCAelCw0en6QE2oxi6paHttS0UAxavM_FwA';\nconst subject = 'mailto:contact@onoa-fitness.com';\n\nwebpush.setVapidDetails(subject, publicVapidKey, privateVapidKey);\n\nconst record = $('Webhook').item.json.body.record;\nconst payload = JSON.stringify({\n  title: record.title || 'ONOA Fitness',\n  body: record.message || 'Nouvelle alerte',\n  icon: 'https://onoa-fitness.com/icon-192.png',\n  url: '/'\n});\n\nconst results = [];\n\nfor (const item of $input.all()) {\n  const pushSubscription = {\n    endpoint: item.json.endpoint,\n    keys: {\n      p256dh: item.json.p256dh,\n      auth: item.json.auth_key\n    }\n  };\n\n  try {\n    await webpush.sendNotification(pushSubscription, payload);\n    results.push({ json: { success: true, endpoint: pushSubscription.endpoint } });\n  } catch (error) {\n    if (error.statusCode === 410 || error.statusCode === 404) {\n      results.push({ \n        json: { \n          success: false, \n          error: 'Subscription expired',\n          endpoint: pushSubscription.endpoint,\n          action: 'DELETE_FROM_SUPABASE'\n        } \n      });\n    } else {\n      results.push({ json: { success: false, error: error.message, endpoint: pushSubscription.endpoint } });\n    }\n  }\n}\n\nreturn results;"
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
        "operation": "delete",
        "table": "push_subscriptions",
        "filters": {
          "conditions": [
            {
              "keyName": "endpoint",
              "condition": "eq",
              "keyValue": "={{ $json.endpoint }}"
            }
          ]
        }
      },
      "name": "Delete Expired Subscription",
      "type": "n8n-nodes-base.supabase",
      "typeVersion": 1,
      "position": [1000, 200],
      "credentials": {
        "supabaseApi": {
          "id": "supabase-credential-id",
          "name": "Supabase account"
        }
      }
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

req = urllib.request.Request(url, data=json.dumps(workflow_data).encode('utf-8'), headers={'X-N8N-API-KEY': api_key, 'Content-Type': 'application/json', 'Accept': 'application/json'}, method='POST')
try:
    res = urllib.request.urlopen(req, context=ctx)
    print("Success deploying n8n workflow:")
    print(res.read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print('HTTP Error:', e.code)
    print(e.read().decode('utf-8'))
except Exception as e:
    print('Error deploying:', e)
