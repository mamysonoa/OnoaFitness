import re

with open('src/components/Dashboard.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add import if missing
if 'import { WhatsAppTerminal }' not in content:
    content = content.replace("import { AdminPanel } from './AdminPanel';", "import { AdminPanel } from './AdminPanel';\nimport { WhatsAppTerminal } from './WhatsAppTerminal';")

# Replace scanner block
scanner_pattern = r"""          {\/\* ONOA QR Code Scan & Control Scanner Module for Staff \(Admin, Manager, Support, Dev\) \*\/\}[\s\S]*?(?=          \{activeTab === 'clients' && isStaff && \()"""

new_scanner_block = """          {/* ONOA QR Code Scan & Control Scanner Module for Staff (Admin, Manager, Support, Dev) */}
              {activeTab === 'scanner' && isStaff && (
                <section className="space-y-6">
                  <WhatsAppTerminal />
                </section>
              )}

              
"""

content = re.sub(scanner_pattern, new_scanner_block, content)

with open('src/components/Dashboard.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated Dashboard.tsx with WhatsAppTerminal")
