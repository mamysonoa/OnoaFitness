import re

with open('src/components/AdminPanel.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Remove the 'System & Security' section from ADMIN_SECTIONS array
admin_sections_pattern = r"""\s*{\s*id:\s*'system',\s*label:\s*'Système & Sécurité',\s*icon:\s*Settings,\s*subsections:\s*\[\s*{\s*id:\s*'whatsapp',\s*label:\s*'Connexion WhatsApp',\s*icon:\s*Smartphone\s*}\s*\]\s*},\s*"""
content = re.sub(admin_sections_pattern, "", content)

# Change default activeSectionId to 'media' and activeSubSectionId to 'images'
content = content.replace("const [activeSectionId, setActiveSectionId] = useState('system');", "const [activeSectionId, setActiveSectionId] = useState('media');")
content = content.replace("const [activeSubSectionId, setActiveSubSectionId] = useState('whatsapp');", "const [activeSubSectionId, setActiveSubSectionId] = useState('images');")

# Remove WhatsApp states
states_pattern = r"""  // WhatsApp Pairing & Connection States[\s\S]*?(?=  const handleFileUpload)"""
content = re.sub(states_pattern, "", content)

# Remove the SYSTEM & SECURITY rendering block
system_block_pattern = r"""            {\/\* --- SYSTEM & SECURITY --- \*\/\}[\s\S]*?(?=            {\/\* --- MEDIA & LINKS --- \*\/})"""
content = re.sub(system_block_pattern, "", content)

with open('src/components/AdminPanel.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed WhatsApp block from AdminPanel.tsx")
