import re

with open('src/components/Dashboard.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Import ClientsManager
if 'import { ClientsManager }' not in content:
    content = content.replace("import { WhatsAppTerminal } from './WhatsAppTerminal';", "import { WhatsAppTerminal } from './WhatsAppTerminal';\nimport { ClientsManager } from './ClientsManager';")

# Replace activeTab === 'clients' block
client_block_pattern = r"""          \{activeTab === 'clients' && isStaff && \(\s*<motion\.section[\s\S]*?La liste complète des clients et contacts sera bientôt disponible ici\.</p>\s*</motion\.section>\s*\)\}"""

new_client_block = """          {activeTab === 'clients' && isStaff && (
            <motion.section 
              initial="hidden" animate="show"
              className="space-y-6 flex flex-col items-center justify-center py-10"
            >
              <ClientsManager />
            </motion.section>
          )}"""

content = re.sub(client_block_pattern, new_client_block, content)

with open('src/components/Dashboard.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated Dashboard with ClientsManager")
