import React from 'react';
import { Image as ImageIcon, Video, Link as LinkIcon } from 'lucide-react';

interface MediaThumbnailProps {
  url: string;
  className?: string;
}

export function MediaThumbnail({ url, className = "" }: MediaThumbnailProps) {
  if (!url) {
    return (
      <div className={`w-12 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 ${className}`}>
        <ImageIcon className="w-5 h-5 text-white/20" />
      </div>
    );
  }

  const isVideo = url.match(/\.(mp4|webm|ogg)$/i) || url.includes('youtube.com') || url.includes('vimeo.com');

  return (
    <div className={`relative w-12 h-12 rounded-lg overflow-hidden border border-white/10 shrink-0 bg-black/40 flex items-center justify-center ${className}`}>
      {isVideo ? (
        <>
          {url.match(/\.(mp4|webm|ogg)$/i) ? (
            <video src={url} className="w-full h-full object-cover opacity-50" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <LinkIcon className="w-4 h-4 text-white/40" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center">
            <Video className="w-5 h-5 text-brand-gold drop-shadow-md" />
          </div>
        </>
      ) : (
        <img src={url} alt="Thumbnail" className="w-full h-full object-cover" onError={(e) => {
          (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
        }} />
      )}
    </div>
  );
}
