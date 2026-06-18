import urllib.request
import json
import ssl

# Test the n8n webhook directly with a fake payload to verify it's alive and responding
N8N_WEBHOOK = 'https://n8n-5s3f.onrender.com/webhook/push-trigger'
ctx = ssl.create_default_context()

payload = {
    "body": {
        "record": {
            "user_id": "00000000-0000-0000-0000-000000000000",
            "title": "Test ONOA Push",
            "message": "Vérification du pipeline n8n - Golden Path Test",
            "type": "info",
            "id": "test-audit-2026"
        }
    }
}

print("=== Test 2: Ping du Webhook n8n ===")
req = urllib.request.Request(
    N8N_WEBHOOK,
    data=json.dumps(payload).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
try:
    res = urllib.request.urlopen(req, context=ctx, timeout=10)
    status = res.getcode()
    body = res.read().decode()
    print(f"✅ Webhook répondu: HTTP {status}")
    print(f"   Réponse: {body}")
except urllib.error.HTTPError as e:
    code = e.code
    body = e.read().decode()
    print(f"HTTP {code}: {body}")
    if code == 404:
        print("⚠️  Webhook path introuvable - vérifier que le workflow est actif sur n8n")
    elif code == 500:
        print("⚠️  Erreur interne n8n - vérifier les logs dans l'interface")
except Exception as e:
    print(f"❌ Erreur réseau: {e}")

print()

# Test 3: Vérifier via l'API n8n que le workflow est bien actif
N8N_API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w'

print("=== Test 3: Statut du Workflow n8n via API ===")
req2 = urllib.request.Request(
    'https://n8n-5s3f.onrender.com/api/v1/workflows?limit=10',
    headers={'X-N8N-API-KEY': N8N_API_KEY, 'Accept': 'application/json'},
    method='GET'
)
try:
    res2 = urllib.request.urlopen(req2, context=ctx, timeout=10)
    data = json.loads(res2.read().decode())
    workflows = data.get('data', [])
    for wf in workflows:
        name = wf.get('name', '?')
        active = wf.get('active', False)
        wf_id = wf.get('id', '?')
        icon = '✅' if active else '❌'
        print(f"  {icon} [{wf_id}] {name} — active={active}")
except Exception as e:
    print(f"❌ Erreur API n8n: {e}")
