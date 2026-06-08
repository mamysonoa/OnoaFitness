import urllib.request
import json
import ssl

apikey = 'OnoaSecureKey2026!'
base_url = 'https://onoa-whatsapp-api.onrender.com'
instance_name = 'OnoaBot'

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# 1. Wake up the API and check instance status
print("Waking up Evolution API on Render (this may take up to 60s if the server is asleep)...")
try:
    req = urllib.request.Request(f"{base_url}/instance/connectionState/{instance_name}", headers={"apikey": apikey})
    res = urllib.request.urlopen(req, context=ctx, timeout=60)
    print("Instance connection state:", json.loads(res.read().decode('utf-8')))
except Exception as e:
    print("Warning during connection state check:", e)
    if hasattr(e, 'read'): print(e.read().decode('utf-8'))

# 2. Set the Webhook to point to the Render n8n instance
webhook_url = "https://n8n-5s3f.onrender.com/webhook/master-router"
payload = {
    "webhook": {
        "enabled": True,
        "url": webhook_url,
        "webhookByEvents": False,
        "events": [
            "MESSAGES_UPSERT"
        ]
    }
}

print(f"Setting webhook for {instance_name} to {webhook_url} ...")
req_hook = urllib.request.Request(f"{base_url}/webhook/set/{instance_name}", data=json.dumps(payload).encode('utf-8'), headers={"apikey": apikey, "Content-Type": "application/json"}, method="POST")
try:
    res_hook = urllib.request.urlopen(req_hook, context=ctx, timeout=30)
    print("Webhook successfully set!")
    print(json.loads(res_hook.read().decode('utf-8')))
except Exception as e:
    print("Error setting webhook:", e)
    if hasattr(e, 'read'): print(e.read().decode('utf-8'))
