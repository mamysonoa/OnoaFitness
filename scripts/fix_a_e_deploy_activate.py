import urllib.request
import json
import ssl

N8N_API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w'
N8N_BASE = 'https://n8n-5s3f.onrender.com/api/v1'
WORKFLOW_ID = '9vqfLuMAVtJjIvyU'
SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloenZncmpxeXl1ZnJqdHNpcHJiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTcwOTEwMCwiZXhwIjoyMDk1Mjg1MTAwfQ.xVlX1xGxvRNi5sYuVK6HZjfzN7_wSdx4G6zdltRN6yQ'
ctx = ssl.create_default_context()

HEADERS = {
    'X-N8N-API-KEY': N8N_API_KEY,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
}

def n8n_request(path, method='GET', body=None):
    url = f"{N8N_BASE}{path}"
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(url, data=data, headers=HEADERS, method=method)
    try:
        res = urllib.request.urlopen(req, context=ctx)
        return json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        print(f'HTTP {e.code}: {e.read().decode()}')
        return None

# ─────────────────────────────────────────────────────────────
# FIX E: Supprimer l'ancien workflow et déployer le nouveau
# ─────────────────────────────────────────────────────────────
print("=== Fix E: Déploiement du Workflow Corrigé ===")

# 1. Désactiver d'abord (nécessaire avant suppression)
deact = n8n_request(f'/workflows/{WORKFLOW_ID}/deactivate', method='POST')
print(f"Désactivation: {deact.get('active') if deact else 'skipped'}")

# 2. Supprimer l'ancien workflow
del_res = n8n_request(f'/workflows/{WORKFLOW_ID}', method='DELETE')
print(f"Suppression ancien workflow: {'OK' if del_res is not None else 'done (or 404)'}")

# 3. Créer le nouveau workflow corrigé (Fix E)
new_workflow = {
    "name": "09 - Web Push VAPID & Self-Healing v2",
    "nodes": [
        {
            "parameters": {
                "httpMethod": "POST",
                "path": "push-trigger",
                "responseMode": "responseNode",
                "options": {}
            },
            "name": "Webhook",
            "type": "n8n-nodes-base.webhook",
            "typeVersion": 1.1,
            "position": [100, 300],
            "webhookId": "push-trigger"
        },
        {
            "parameters": {
                "respondWith": "json",
                "responseBody": "={ \"status\": \"accepted\" }",
                "options": {}
            },
            "name": "Respond 200 Immediately",
            "type": "n8n-nodes-base.respondToWebhook",
            "typeVersion": 1.1,
            "position": [300, 100]
        },
        {
            "parameters": {
                "method": "GET",
                "url": "https://ihzvgrjqyyufrjtsiprb.supabase.co/rest/v1/push_subscriptions",
                "sendQuery": True,
                "queryParameters": {
                    "parameters": [
                        {"name": "user_id", "value": "=eq.={{ $json.body.record.user_id }}"},
                        {"name": "select", "value": "*"}
                    ]
                },
                "sendHeaders": True,
                "headerParameters": {
                    "parameters": [
                        {"name": "apikey", "value": SUPABASE_SERVICE_KEY},
                        {"name": "Authorization", "value": f"Bearer {SUPABASE_SERVICE_KEY}"}
                    ]
                },
                "options": {}
            },
            "name": "Get Subscriptions",
            "type": "n8n-nodes-base.httpRequest",
            "typeVersion": 4.1,
            "position": [300, 350]
        },
        {
            "parameters": {
                "language": "javaScript",
                "jsCode": """const webpush = require('web-push');
const PUBLIC_VAPID = 'BGIPevCjbHRo3rX3Kj6HX07C4AzL3qmHCaYHrBByPy5vI8CoJLPzf8e3NpBmm5MLOSwHMAnrTXC1Krl952KlsqU';
const PRIVATE_VAPID = 'mWOp6Ls6SCAelCw0en6QE2oxi6paHttS0UAxavM_FwA';
webpush.setVapidDetails('mailto:contact@onoa-fitness.com', PUBLIC_VAPID, PRIVATE_VAPID);

const record = $('Webhook').first().json.body.record;
const payload = JSON.stringify({
  title: record.title || 'ONOA Fitness',
  body: record.message || 'Nouvelle notification',
  icon: '/icon-192.png',
  url: record.url || '/'
});

const results = [];
// Each item from HTTP Request node = one subscription row (correct iteration)
for (const item of $input.all()) {
  const sub = item.json;
  if (!sub || !sub.endpoint) continue;
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
      payload
    );
    results.push({ json: { success: true, endpoint: sub.endpoint } });
  } catch (err) {
    const expired = err.statusCode === 410 || err.statusCode === 404;
    results.push({ json: { success: false, expired, endpoint: sub.endpoint, error: err.message } });
  }
}
return results.length ? results : [{ json: { success: true, note: 'no_subscriptions' } }];"""
            },
            "name": "Send Web Push",
            "type": "n8n-nodes-base.code",
            "typeVersion": 2,
            "position": [500, 350]
        },
        {
            "parameters": {
                "conditions": {
                    "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict"},
                    "conditions": [
                        {
                            "leftValue": "={{ $json.expired }}",
                            "rightValue": True,
                            "operator": {"type": "boolean", "operation": "equals"}
                        }
                    ]
                },
                "options": {}
            },
            "name": "Is Expired?",
            "type": "n8n-nodes-base.if",
            "typeVersion": 2,
            "position": [700, 350]
        },
        {
            "parameters": {
                "method": "DELETE",
                "url": "https://ihzvgrjqyyufrjtsiprb.supabase.co/rest/v1/push_subscriptions",
                "sendQuery": True,
                "queryParameters": {
                    "parameters": [
                        {"name": "endpoint", "value": "=eq.={{ $json.endpoint }}"}
                    ]
                },
                "sendHeaders": True,
                "headerParameters": {
                    "parameters": [
                        {"name": "apikey", "value": SUPABASE_SERVICE_KEY},
                        {"name": "Authorization", "value": f"Bearer {SUPABASE_SERVICE_KEY}"},
                        {"name": "Prefer", "value": "return=minimal"}
                    ]
                },
                "options": {
                    "response": {"response": {"neverError": True}}
                }
            },
            "name": "Delete Expired Sub",
            "type": "n8n-nodes-base.httpRequest",
            "typeVersion": 4.1,
            "position": [900, 250]
        }
    ],
    "connections": {
        "Webhook": {
            "main": [
                [{"node": "Respond 200 Immediately", "type": "main", "index": 0}],
                [{"node": "Get Subscriptions", "type": "main", "index": 0}]
            ]
        },
        "Get Subscriptions": {
            "main": [[{"node": "Send Web Push", "type": "main", "index": 0}]]
        },
        "Send Web Push": {
            "main": [[{"node": "Is Expired?", "type": "main", "index": 0}]]
        },
        "Is Expired?": {
            "main": [
                [{"node": "Delete Expired Sub", "type": "main", "index": 0}],
                []
            ]
        }
    },
    "settings": {"executionOrder": "v1"}
}

created = n8n_request('/workflows', method='POST', body=new_workflow)
if created and 'id' in created:
    new_id = created['id']
    print(f"Nouveau workflow créé: ID={new_id}")
    
    # 4. Activer le nouveau workflow (Fix A)
    print("\n=== Fix A: Activation du Workflow ===")
    activated = n8n_request(f'/workflows/{new_id}/activate', method='POST')
    if activated:
        print(f"✅ Workflow ACTIF: {activated.get('active')}")
    else:
        print("❌ Échec activation")
    
    # 5. Sauvegarder le JSON final dans n8n-workflows/
    final_data = n8n_request(f'/workflows/{new_id}')
    if final_data:
        with open('/Users/yvoa1708/antigravity/Ofitness-Onoa/n8n-workflows/09-web-push-vapid.json', 'w', encoding='utf-8') as f:
            json.dump(final_data, f, indent=2, ensure_ascii=False)
        print(f"✅ Sauvegardé: n8n-workflows/09-web-push-vapid.json")
else:
    print(f"❌ Échec création workflow: {created}")
