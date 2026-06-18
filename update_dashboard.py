import re

with open('src/components/Dashboard.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Extract the Scanner module from `home`
scanner_start_marker = "{/* ONOA QR Code Scan & Control Scanner Module for Staff (Admin, Manager, Support, Dev) */}"
# The scanner module ends just before "Special Reward Card (Client only)"
scanner_end_marker = "{/* Special Reward Card (Client only) */}"

start_idx = content.find(scanner_start_marker)
end_idx = content.find(scanner_end_marker)

if start_idx != -1 and end_idx != -1:
    scanner_code = content[start_idx:end_idx]
    # Remove scanner from original content
    content = content[:start_idx] + content[end_idx:]
    
    # Modify the scanner code to be its own activeTab block
    # Currently it starts with `{(user.role === 'support' || user.role === 'admin' || user.role === 'manager' || user.role === 'dev') && (`
    # We want it to be `{activeTab === 'scanner' && isStaff && (`
    scanner_code = scanner_code.replace(
        "{(user.role === 'support' || user.role === 'admin' || user.role === 'manager' || user.role === 'dev') && (",
        "{activeTab === 'scanner' && isStaff && ("
    )
    
    # 2. Replace `admin` tab block with `cms`, `config`, `clients`, and insert `scanner` before them.
    admin_tab_marker = "{activeTab === 'admin' && isStaff && ("
    # Find the closing tag of admin block. It ends around line 1235 just before `</div>` and `</div>` and `Navigation Dock`
    nav_dock_marker = "{/* Navigation Dock */}"
    admin_start_idx = content.find(admin_tab_marker)
    nav_dock_idx = content.find(nav_dock_marker)
    
    if admin_start_idx != -1 and nav_dock_idx != -1:
        # Find the actual closing sequence:
        #           )}
        #
        #         </div>
        #       </div>
        #
        #       {/* Navigation Dock */}
        
        # Look backwards from nav_dock_idx to find the `)}`
        
        replacement = f"""
          {scanner_code}
          {{activeTab === 'clients' && isStaff && (
            <motion.section 
              initial="hidden" animate="show"
              className="space-y-6 flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/10">
                <Users className="w-8 h-8 text-brand-gold" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-widest text-white">Gestion des Clients</h2>
              <p className="text-[10px] sm:text-xs text-white/40 uppercase tracking-[0.2em] font-bold max-w-sm">La liste complète des clients et contacts sera bientôt disponible ici.</p>
            </motion.section>
          )}}

          {{activeTab === 'cms' && isStaff && (
            <motion.section initial="hidden" animate="show" className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <Layout className="w-5 h-5 text-brand-gold" />
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">GESTION DES CONTENUS (CMS)</h2>
              </div>
              <SiteCustomizer userRole={{user.role}} siteContent={{siteContent}} userFullName={{user.fullName}} />
            </motion.section>
          )}}

          {{activeTab === 'config' && isStaff && (
            <motion.section initial="hidden" animate="show" className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <Settings className="w-5 h-5 text-brand-gold" />
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">PARAMÈTRES SYSTÈME</h2>
              </div>
              
              {{isAdmin && (
                <div className="space-y-4 bg-brand-dark-gray/30 p-6 rounded-[32px] border border-white/5 mb-6">
                  <div className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-gold mb-2">Configurations Générales</div>
                  <AdminPanel config={{config}} onUpdate={{onUpdateConfig}} />
                </div>
              )}}

              <PermissionsTable />
            </motion.section>
          )}}
"""
        
        # We need to find the `)}` that closes the admin section. 
        # Since we are replacing the whole `activeTab === 'admin' && isStaff && (` block up to its `)}`
        admin_end_search = content[admin_start_idx:nav_dock_idx]
        
        # The block is roughly:
        # {activeTab === 'admin' && isStaff && (
        #   <motion.section ...>
        #     ...
        #   </motion.section>
        # )}
        # Find the last `)}` in this snippet before the `</div>`s
        last_paren_idx = admin_end_search.rfind(")}")
        if last_paren_idx != -1:
            admin_end_idx = admin_start_idx + last_paren_idx + 2
            
            content = content[:admin_start_idx] + replacement + content[admin_end_idx:]

with open('src/components/Dashboard.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Dashboard.tsx updated successfully!")
