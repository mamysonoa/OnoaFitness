import json, os

# ============================================
# FIX 1: 04-cxgenie-unified-events.json
# - Bug #1: fullName → full_name, upsert to cxgenie_leads instead of profiles
# - Bug #3: Phone normalization handles 7 digits + country_code
# - Bug #4: Remove broken GET /bot-sessions/ call, use payload data directly
# - Bug #5: Target cxgenie_leads instead of profiles
# ============================================
with open("n8n-workflows/04-cxgenie-unified-events.json", "r") as f:
    wf04 = json.load(f)

SUPABASE_SERVICE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloenZncmpxeXl1ZnJqdHNpcHJiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTcwOTEwMCwiZXhwIjoyMDk1Mjg1MTAwfQ.xVlX1xGxvRNi5sYuVK6HZjfzN7_wSdx4G6zdltRN6yQ"
SUPABASE_URL = "https://ihzvgrjqyyufrjtsiprb.supabase.co"

# New Classify Event code that extracts ALL data from the CxGenie webhook payload
NEW_CLASSIFY_CODE = r"""const body = $input.item.json.body || {};
let eventType = "unknown";

if (body.event) {
  if (body.event.includes("no_answer") || body.event.includes("no-answer")) {
    eventType = "no_answer";
  } else if (body.event.includes("message") || body.event.includes("receive") || body.event.includes("lead")) {
    eventType = "new_message";
  } else if (body.event.includes("api")) {
    eventType = "api_response";
  }
}

// Extract session ID from message or root
const sessionId = body.message?.session_id || body.session_id || body.id || "";

// Extract customer data - CxGenie sends it in body.customer
const customerPhone = body.customer?.phone_number || body.customer?.phone || body.phone || body.phone_number || "";
const customerName = body.customer?.name || body.name || "Prospect ONOA";
const customerEmail = body.customer?.email || body.email || "";
const countryCode = body.customer?.country_code || body.country_code || "+225";
const customerId = body.customer?.id || "";

// Extract last message content for escalation alerts
const lastMessageContent = body.message?.content || "";

if (eventType === "unknown") {
  if (customerPhone || customerName !== "Prospect ONOA") {
    eventType = "new_message";
  } else if (sessionId) {
    eventType = "no_answer";
  }
}

return {
  json: {
    eventType,
    sessionId,
    customerPhone,
    customerName,
    customerEmail,
    countryCode,
    customerId,
    lastMessageContent,
    originalBody: body
  }
};"""

# New Normalize Phone code that handles 7-digit numbers + country_code
NEW_NORMALIZE_CODE = r"""const json = $input.item.json;
let phone = json.customerPhone || "";
let name = json.customerName || "Prospect ONOA";
let email = json.customerEmail || "";
let countryCode = json.countryCode || "+225";
let customerId = json.customerId || "";

// Clean the phone number
let cleaned = phone.replace(/[^\d]/g, '');

// If the number has fewer than 8 digits (e.g. 7604141 from CxGenie),
// it needs the country_code prefix treatment
// CxGenie sends country_code separately (e.g. "+225") and phone as local digits

// Strip any leading country code that might be included
if (cleaned.startsWith('225') && cleaned.length > 9) {
  cleaned = cleaned.substring(3);
}

// Remove leading 0 if present (local format)
if (cleaned.startsWith('0') && (cleaned.length === 10 || cleaned.length === 9)) {
  cleaned = cleaned.substring(1);
}

// Handle 8-digit old format → 10-digit new format (Ivory Coast migration)
if (cleaned.length === 8) {
  const prefix2 = cleaned.substring(0, 2);
  const isOrange = ['07','08','09','47','48','49','67','68','69','77','78','79','87','88','89','97','98'].includes(prefix2);
  const isMtn = ['04','05','06','44','45','46','64','65','66','74','75','76','84','85','86','94','95','96','40','50','60','70','80','90'].includes(prefix2);
  const isMoov = ['01','02','03','41','42','43','61','62','63','71','72','73','81','82','83','91','92'].includes(prefix2);

  if (isOrange) {
    cleaned = '07' + cleaned;
  } else if (isMtn) {
    cleaned = '05' + cleaned;
  } else if (isMoov) {
    cleaned = '01' + cleaned;
  }
}

// Handle 7-digit numbers (very old format or partial) - prefix with 0 and retry
if (cleaned.length === 7) {
  // Try to detect operator from first digit
  const first = cleaned[0];
  if (['7','8','9'].includes(first)) {
    cleaned = '07' + cleaned; // Orange
  } else if (['4','5','6'].includes(first)) {
    cleaned = '05' + cleaned; // MTN  
  } else if (['1','2','3'].includes(first)) {
    cleaned = '01' + cleaned; // Moov
  } else {
    cleaned = '07' + cleaned; // Default to Orange
  }
}

// Remove leading 0 for international format
if (cleaned.length === 10 && cleaned.startsWith('0')) {
  cleaned = cleaned.substring(1);
}

const normalizedPhone = `+225${cleaned}`;

return {
  json: {
    full_name: name,
    whatsapp: normalizedPhone,
    email: email,
    cxgenie_customer_id: customerId,
    sessionId: json.sessionId || ""
  }
};"""

# New Format Alert code that uses data directly from Classify Event (no API call needed)
NEW_FORMAT_ALERT_CODE = r"""const json = $input.item.json;
const name = json.customerName || "Client Anonyme";
const phone = json.customerPhone || "Non renseigné";
const countryCode = json.countryCode || "+225";
const lastMessage = json.lastMessageContent || "...";

const alertMessage = `⚠️ *ALERTE ONOA : Chatbot Bloqué*\n\n` +
  `*Client* : ${name}\n` +
  `*WhatsApp* : ${countryCode}${phone}\n\n` +
  `*Dernier message incompris* :\n` +
  `_"${lastMessage}"_\n\n` +
  `Veuillez prendre le relais rapidement.`;

return {
  json: {
    messageText: alertMessage,
    recipientNumber: "2250101352836",
    sessionId: json.sessionId || "",
    customerPhone: `${countryCode}${phone}`,
    status: "escalated"
  }
};"""

SUPABASE_HEADERS = [
    {"name": "apikey", "value": SUPABASE_SERVICE_KEY},
    {"name": "Authorization", "value": f"Bearer {SUPABASE_SERVICE_KEY}"},
    {"name": "Prefer", "value": "resolution=merge-duplicates"}
]

# Build entirely new clean nodes list
new_nodes = [
    # Webhook
    {
        "parameters": {"httpMethod": "POST", "path": "cxgenie-events", "options": {}},
        "name": "Webhook CxGenie Events",
        "type": "n8n-nodes-base.webhook",
        "typeVersion": 1.1,
        "position": [250, 300]
    },
    # Classify Event
    {
        "parameters": {"mode": "runOnceForEachItem", "jsCode": NEW_CLASSIFY_CODE},
        "name": "Classify Event",
        "type": "n8n-nodes-base.code",
        "typeVersion": 2,
        "position": [450, 300]
    },
    # Route Event (Switch)
    {
        "parameters": {
            "dataType": "string",
            "value1": "={{ $json.eventType }}",
            "rules": {"rules": [
                {"operation": "equal", "value2": "no_answer"},
                {"operation": "equal", "value2": "new_message"},
                {"operation": "equal", "value2": "api_response"}
            ]}
        },
        "name": "Route Event",
        "type": "n8n-nodes-base.switch",
        "typeVersion": 1,
        "position": [650, 300]
    },
    # === NO ANSWER BRANCH (Bug #4 fixed: no more API call) ===
    # Format Alert Message (uses data directly)
    {
        "parameters": {"mode": "runOnceForEachItem", "jsCode": NEW_FORMAT_ALERT_CODE},
        "name": "Format Alert Message",
        "type": "n8n-nodes-base.code",
        "typeVersion": 2,
        "position": [850, 100]
    },
    # Send WhatsApp to Assistant
    {
        "parameters": {
            "method": "POST",
            "url": "https://onoa-whatsapp-api.onrender.com/message/sendText/OnoaBot",
            "sendHeaders": True,
            "headerParameters": {"parameters": [{"name": "apikey", "value": "OnoaSecureKey2026!"}]},
            "sendBody": True,
            "bodyParameters": {"parameters": [
                {"name": "number", "value": "={{ $json.recipientNumber }}"},
                {"name": "text", "value": "={{ $json.messageText }}"}
            ]},
            "options": {}
        },
        "name": "Send WhatsApp to Assistant",
        "type": "n8n-nodes-base.httpRequest",
        "typeVersion": 4.1,
        "position": [1100, 50]
    },
    # Upsert Session status (escalated)
    {
        "parameters": {
            "method": "POST",
            "url": f"{SUPABASE_URL}/rest/v1/cxgenie_sessions",
            "sendHeaders": True,
            "headerParameters": {"parameters": SUPABASE_HEADERS},
            "sendBody": True,
            "bodyParameters": {"parameters": [
                {"name": "cxgenie_session_id", "value": "={{ $json.sessionId }}"},
                {"name": "customer_whatsapp", "value": "={{ $json.customerPhone }}"},
                {"name": "status", "value": "={{ $json.status }}"}
            ]},
            "options": {}
        },
        "name": "Upsert Session status",
        "type": "n8n-nodes-base.httpRequest",
        "typeVersion": 4.1,
        "position": [1100, 200]
    },
    # === NEW MESSAGE BRANCH (Bugs #1, #3, #5 fixed) ===
    # Normalize Phone
    {
        "parameters": {"mode": "runOnceForEachItem", "jsCode": NEW_NORMALIZE_CODE},
        "name": "Normalize Phone",
        "type": "n8n-nodes-base.code",
        "typeVersion": 2,
        "position": [850, 350]
    },
    # Upsert Supabase Lead (BUG #1 + #5 fix: cxgenie_leads with full_name)
    {
        "parameters": {
            "method": "POST",
            "url": f"{SUPABASE_URL}/rest/v1/cxgenie_leads",
            "sendHeaders": True,
            "headerParameters": {"parameters": SUPABASE_HEADERS},
            "sendBody": True,
            "bodyParameters": {"parameters": [
                {"name": "full_name", "value": "={{ $json.full_name }}"},
                {"name": "whatsapp", "value": "={{ $json.whatsapp }}"},
                {"name": "email", "value": "={{ $json.email }}"},
                {"name": "cxgenie_customer_id", "value": "={{ $json.cxgenie_customer_id }}"}
            ]},
            "options": {}
        },
        "name": "Upsert Lead",
        "type": "n8n-nodes-base.httpRequest",
        "typeVersion": 4.1,
        "position": [1100, 300]
    },
    # Upsert Session (Lead) - active
    {
        "parameters": {
            "method": "POST",
            "url": f"{SUPABASE_URL}/rest/v1/cxgenie_sessions",
            "sendHeaders": True,
            "headerParameters": {"parameters": SUPABASE_HEADERS},
            "sendBody": True,
            "bodyParameters": {"parameters": [
                {"name": "cxgenie_session_id", "value": "={{ $json.sessionId }}"},
                {"name": "customer_whatsapp", "value": "={{ $json.whatsapp }}"},
                {"name": "status", "value": "active"}
            ]},
            "options": {}
        },
        "name": "Upsert Session (Lead)",
        "type": "n8n-nodes-base.httpRequest",
        "typeVersion": 4.1,
        "position": [1100, 450]
    },
    # === API RESPONSE BRANCH ===
    {
        "parameters": {
            "method": "POST",
            "url": f"{SUPABASE_URL}/rest/v1/cxgenie_sessions",
            "sendHeaders": True,
            "headerParameters": {"parameters": SUPABASE_HEADERS},
            "sendBody": True,
            "bodyParameters": {"parameters": [
                {"name": "cxgenie_session_id", "value": '={{ $json.sessionId || "unknown" }}'},
                {"name": "customer_whatsapp", "value": '={{ $json.customerPhone || "unknown" }}'},
                {"name": "status", "value": "api_call"}
            ]},
            "options": {}
        },
        "name": "Log API Event in Supabase",
        "type": "n8n-nodes-base.httpRequest",
        "typeVersion": 4.1,
        "position": [850, 600]
    }
]

new_connections = {
    "Webhook CxGenie Events": {"main": [[{"node": "Classify Event", "type": "main", "index": 0}]]},
    "Classify Event": {"main": [[{"node": "Route Event", "type": "main", "index": 0}]]},
    "Route Event": {"main": [
        [{"node": "Format Alert Message", "type": "main", "index": 0}],
        [{"node": "Normalize Phone", "type": "main", "index": 0}],
        [{"node": "Log API Event in Supabase", "type": "main", "index": 0}]
    ]},
    "Format Alert Message": {"main": [[
        {"node": "Send WhatsApp to Assistant", "type": "main", "index": 0},
        {"node": "Upsert Session status", "type": "main", "index": 0}
    ]]},
    "Normalize Phone": {"main": [[
        {"node": "Upsert Lead", "type": "main", "index": 0},
        {"node": "Upsert Session (Lead)", "type": "main", "index": 0}
    ]]}
}

wf04["nodes"] = new_nodes
wf04["connections"] = new_connections

with open("n8n-workflows/04-cxgenie-unified-events.json", "w") as f:
    json.dump(wf04, f, indent=2)
print("✅ Fixed 04-cxgenie-unified-events.json (Bugs #1, #3, #4, #5)")

# ============================================
# FIX 2: 06-cxgenie-knowledge-sync.json (Bug #6)
# ============================================
with open("n8n-workflows/06-cxgenie-knowledge-sync.json", "r") as f:
    wf06k = json.load(f)

for node in wf06k["nodes"]:
    if node["name"] == "Push to CxGenie":
        for param in node["parameters"]["bodyParameters"]["parameters"]:
            if param["name"] == "bot_id" and param["value"] == "VOTRE_BOT_ID_ICI":
                param["value"] = "9fe5b3a7-9221-4259-a42c-c28a3e351951"

with open("n8n-workflows/06-cxgenie-knowledge-sync.json", "w") as f:
    json.dump(wf06k, f, indent=2)
print("✅ Fixed 06-cxgenie-knowledge-sync.json (Bug #6)")

# ============================================
# FIX 3: 06-keep-alive-ping.json → rename to 08 + remove active (Bug #7)
# ============================================
with open("n8n-workflows/06-keep-alive-ping.json", "r") as f:
    wf_ping = json.load(f)

# Remove the "active" field
wf_ping.pop("active", None)
wf_ping["name"] = "08 - ONOA Keep-Alive Ping"

# Write to new file
with open("n8n-workflows/08-keep-alive-ping.json", "w") as f:
    json.dump(wf_ping, f, indent=2)

# Remove old file
os.remove("n8n-workflows/06-keep-alive-ping.json")
print("✅ Fixed keep-alive-ping: renamed 06→08, removed active flag (Bug #7)")

print("\n🎉 All workflow fixes applied locally!")
