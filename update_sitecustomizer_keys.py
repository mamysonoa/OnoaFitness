import re

with open('src/components/SiteCustomizer.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add missing fields
# welcome.hero.btnStartSub
if 'welcome.hero.btnStartSub' not in content:
    content = content.replace(
        "{ key: 'welcome.hero.btnStart', label: 'Bouton Accès Client', type: 'text', defaultValue: 'Accès Membre' }",
        "{ key: 'welcome.hero.btnStart', label: 'Bouton Accès Client', type: 'text', defaultValue: 'Accès Membre' },\n          { key: 'welcome.hero.btnStartSub', label: 'Sous-texte Bouton Héros', type: 'text', defaultValue: 'Moins de 20 minutes pour commencer' }"
    )

# welcome.left.programBtn, welcome.left.expertsBtn, welcome.left.mediaBtn
if 'welcome.left.programBtn' not in content:
    content = content.replace(
        "{ key: 'welcome.left.desc', label: 'Description', type: 'textarea', defaultValue: 'Découvrez nos installations premium et nos programmes personnalisés.' }",
        "{ key: 'welcome.left.desc', label: 'Description', type: 'textarea', defaultValue: 'Découvrez nos installations premium et nos programmes personnalisés.' },\n          { key: 'welcome.left.programBtn', label: 'Bouton Voir Programme', type: 'text', defaultValue: 'Voir le programme' },\n          { key: 'welcome.left.expertsBtn', label: 'Bouton Nos Experts', type: 'text', defaultValue: 'Nos experts' },\n          { key: 'welcome.left.mediaBtn', label: 'Bouton Visite et Media', type: 'text', defaultValue: 'Visite et Media' }"
    )

# welcome.right.share, welcome.right.alreadyMember, welcome.right.socials
if 'welcome.right.share' not in content:
    content = content.replace(
        "{ key: 'welcome.right.desc', label: 'Description', type: 'textarea', defaultValue: 'Restez informé de nos événements exclusifs et soirées ONOA.' }",
        "{ key: 'welcome.right.desc', label: 'Description', type: 'textarea', defaultValue: 'Restez informé de nos événements exclusifs et soirées ONOA.' },\n          { key: 'welcome.right.share', label: 'Texte Partager Onoa', type: 'text', defaultValue: 'Partager ONOA' },\n          { key: 'welcome.right.alreadyMember', label: 'Texte Déjà membre', type: 'text', defaultValue: 'Déjà membre ?' },\n          { key: 'welcome.right.socials', label: 'Texte Réseaux sociaux', type: 'text', defaultValue: 'Réseaux sociaux' }"
    )

# Also, if they want MediaThumbnails in SiteCustomizer when there's an image:
# Import MediaThumbnail if not exists
if 'import { MediaThumbnail }' not in content:
    content = content.replace(
        "import { supabase } from '@/utils/supabase/client';",
        "import { supabase } from '@/utils/supabase/client';\nimport { MediaThumbnail } from './MediaThumbnail';"
    )

# In the render loop, if field.key implies a media URL or field value is a URL, show thumbnail
# Column 2 Override Input
td2_pattern = r"""(<td className="p-4 align-top">
\s*\{field\.type === 'textarea' \? \([\s\S]*?\) : \([\s\S]*?\)\}
\s*</td>)"""

new_td2 = """<td className="p-4 align-top">
                      <div className="flex gap-2">
                        <div className="flex-1">
                          {field.type === 'textarea' ? (
                            <textarea
                              disabled={isReadOnly || isFieldLoading}
                              value={valDefault}
                              onChange={(e) => handleCellChange(field.key, e.target.value)}
                              placeholder="Saisir la personnalisation..."
                              className={`w-full min-h-[70px] bg-black/35 border rounded-xl p-2.5 text-xs text-white placeholder-white/20 focus:outline-none transition-colors disabled:opacity-50 resize-y font-medium leading-normal ${isRowDirty ? 'border-brand-gold/50 shadow-[0_0_10px_rgba(255,215,0,0.1)]' : 'border-white/10 focus:border-brand-gold'}`}
                            />
                          ) : (
                            <input
                              type="text"
                              disabled={isReadOnly || isFieldLoading}
                              value={valDefault}
                              onChange={(e) => handleCellChange(field.key, e.target.value)}
                              placeholder="Saisir la personnalisation..."
                              className={`w-full h-10 bg-black/35 border rounded-xl px-3 text-xs text-white placeholder-white/20 focus:outline-none transition-colors disabled:opacity-50 font-medium ${isRowDirty ? 'border-brand-gold/50 shadow-[0_0_10px_rgba(255,215,0,0.1)]' : 'border-white/10 focus:border-brand-gold'}`}
                            />
                          )}
                        </div>
                        {(field.key.includes('url') || field.key.includes('logo') || valDefault.startsWith('http')) && (
                          <MediaThumbnail url={valDefault} />
                        )}
                      </div>
                    </td>"""

content = re.sub(td2_pattern, new_td2, content)

with open('src/components/SiteCustomizer.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated SiteCustomizer")
