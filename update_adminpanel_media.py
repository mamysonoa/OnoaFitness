import re

with open('src/components/AdminPanel.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add MediaThumbnail import
if 'import { MediaThumbnail }' not in content:
    content = content.replace("import { supabase } from '@/utils/supabase/client';", "import { supabase } from '@/utils/supabase/client';\nimport { MediaThumbnail } from './MediaThumbnail';")

# Find and replace fields to add thumbnails
# Logo
logo_block_pattern = r"""                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={localConfig\.logoUrl}
                          onChange={\(e\) => setLocalConfig\({...localConfig, logoUrl: e\.target\.value}\)}
                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-sm focus:outline-none focus:border-brand-gold transition-colors"
                          placeholder="Ex: https://..."
                        />
                        <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                      </div>"""
new_logo_block = """                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={localConfig.logoUrl}
                          onChange={(e) => setLocalConfig({...localConfig, logoUrl: e.target.value})}
                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-sm focus:outline-none focus:border-brand-gold transition-colors"
                          placeholder="Ex: https://..."
                        />
                        <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                      </div>
                      <MediaThumbnail url={localConfig.logoUrl} />"""

content = re.sub(logo_block_pattern, new_logo_block, content)

# Add Logo White Bg
logo_section_pattern = r"""                  <div className="space-y-4">
                    <div>
                      <label className="text-\[10px\] uppercase tracking-widest text-white/40 font-bold ml-1 mb-1 block">
                        Logo Principal \(URL\)
                      </label>
                      <div className="flex gap-2 items-center">
                        <div className="relative">
                          <Button variant="outline" className="h-11 px-4 bg-brand-dark-gray border-white/10 hover:bg-white/5 hover:text-brand-gold text-xs relative overflow-hidden">
                            \{uploadingState\['logoUrl'\] \? <Loader2 className="w-3 h-3 animate-spin"/\> : <UploadCloud className="w-3 h-3"/\>\}
                            <span className="ml-2">Uploader</span>
                            <input type="file" onChange={\(e\) => handleFileUpload\(e, 'logoUrl'\)} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/\*" />
                          </Button>
                        </div>
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value=\{localConfig\.logoUrl\}
                            onChange=\{\(e\) => setLocalConfig\(\{\.\.\.localConfig, logoUrl: e\.target\.value\}\)\}
                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-sm focus:outline-none focus:border-brand-gold transition-colors"
                            placeholder="Ex: https://\.\.\."
                          />
                          <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                        </div>
                        <MediaThumbnail url=\{localConfig\.logoUrl\} />
                      </div>
                    </div>"""

new_logo_section = """                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1 mb-1 block">
                        Logo Principal (Fond Noir)
                      </label>
                      <div className="flex gap-2 items-center">
                        <div className="relative">
                          <Button variant="outline" className="h-11 px-4 bg-brand-dark-gray border-white/10 hover:bg-white/5 hover:text-brand-gold text-xs relative overflow-hidden">
                            {uploadingState['logoUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                            <span className="ml-2">Uploader</span>
                            <input type="file" onChange={(e) => handleFileUpload(e, 'logoUrl')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                          </Button>
                        </div>
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={localConfig.logoUrl}
                            onChange={(e) => setLocalConfig({...localConfig, logoUrl: e.target.value})}
                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-sm focus:outline-none focus:border-brand-gold transition-colors"
                            placeholder="Ex: https://..."
                          />
                          <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                        </div>
                        <MediaThumbnail url={localConfig.logoUrl} />
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1 mb-1 block">
                        Logo Principal (Fond Blanc)
                      </label>
                      <div className="flex gap-2 items-center">
                        <div className="relative">
                          <Button variant="outline" className="h-11 px-4 bg-brand-dark-gray border-white/10 hover:bg-white/5 hover:text-brand-gold text-xs relative overflow-hidden">
                            {uploadingState['logoWhiteBgUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                            <span className="ml-2">Uploader</span>
                            <input type="file" onChange={(e) => handleFileUpload(e, 'logoWhiteBgUrl')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                          </Button>
                        </div>
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={localConfig.logoWhiteBgUrl || ''}
                            onChange={(e) => setLocalConfig({...localConfig, logoWhiteBgUrl: e.target.value})}
                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-sm focus:outline-none focus:border-brand-gold transition-colors"
                            placeholder="Ex: https://..."
                          />
                          <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                        </div>
                        <MediaThumbnail url={localConfig.logoWhiteBgUrl || ''} className="bg-white/10" />
                      </div>
                    </div>"""

content = re.sub(logo_section_pattern, new_logo_section, content)

# Do similar for virtualTourUrl, guideUrl, programMediaUrl, scheduleMediaUrl
# Helper function to append MediaThumbnail
def add_thumbnail(match):
    field = match.group(1)
    full_str = match.group(0)
    return full_str + f'\n                        <MediaThumbnail url={{localConfig.{field} || \'\'}} />'

field_input_pattern = r"""                      <div className="relative flex-1">
                        <input
                          type="text"
                          value=\{localConfig\.(\w+)(?: \|\| '')?\}
                          onChange=\{\(e\) => setLocalConfig\(\{\.\.\.localConfig, \1: e\.target\.value\}\)\}
                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-sm focus:outline-none focus:border-brand-gold transition-colors"
                          placeholder="[^"]*"
                        />
                        <(?:Link|FileText|Image|Video) className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                      </div>"""

content = re.sub(field_input_pattern, add_thumbnail, content)

with open('src/components/AdminPanel.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Added thumbnails and logoWhiteBgUrl to AdminPanel")
