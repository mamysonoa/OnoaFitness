import json

file_path = "n8n-workflows/04-cxgenie-unified-events.json"
with open(file_path, "r") as f:
    data = json.load(f)

for node in data["nodes"]:
    if node["name"] == "Classify Event":
        node["parameters"]["jsCode"] = """const body = $input.item.json.body || {};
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

const sessionId = body.message?.session_id || body.session_id || body.id || "";
const customerPhone = body.customer?.phone_number || body.customer?.phone || body.phone || body.phone_number || "";
const customerName = body.customer?.name || body.name || "Prospect ONOA";
const customerEmail = body.customer?.email || body.email || "";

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
    originalBody: body
  }
};"""

    elif node["name"] == "Get Chat Session Details":
        node["parameters"]["url"] = "=https://portal.cxgenie.ai/api/v1/bot-sessions/{{ $json.sessionId }}?workspace_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ3b3Jrc3BhY2VfaWQiOiI2YmQ1ODdkMS0xNGNiLTQ3MzQtOTczYy1jOWZhNDc1Y2ViZjYiLCJpYXQiOjE3NDQwODg5MjR9.UW3e1QNNu2_kKrkChUpuinRag441MdtOa_GdBweDj2c"

    elif node["name"] == "Normalize Phone":
        node["parameters"]["jsCode"] = """const json = $input.item.json;
let phone = json.customerPhone || "";
let name = json.customerName || "Prospect ONOA";
let email = json.customerEmail || "";

let cleaned = phone.replace(/[^\\d+]/g, '');

if (cleaned.startsWith('+225')) {
  cleaned = cleaned.substring(4);
} else if (cleaned.startsWith('225') && cleaned.length > 8) {
  cleaned = cleaned.substring(3);
}

if (cleaned.startsWith('0') && cleaned.length === 10) {
  cleaned = cleaned.substring(1);
}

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

if (cleaned.length === 10 && cleaned.startsWith('0')) {
  cleaned = cleaned.substring(1);
}

const normalizedPhone = `+225${cleaned}`;

return {
  json: {
    fullName: name,
    whatsapp: normalizedPhone,
    email: email,
    sessionId: json.sessionId || ""
  }
};"""

    elif node["name"] == "Log API Event in Supabase":
        for param in node["parameters"]["bodyParameters"]["parameters"]:
            if param["name"] == "cxgenie_session_id":
                param["value"] = "={{ $json.sessionId || \"unknown\" }}"
            elif param["name"] == "customer_whatsapp":
                param["value"] = "={{ $json.customerPhone || \"unknown\" }}"

with open(file_path, "w") as f:
    json.dump(data, f, indent=2)

print("Patch applied successfully.")
