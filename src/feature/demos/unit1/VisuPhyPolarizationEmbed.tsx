import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export function VisuPhyPolarizationEmbed() {
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(true)

  return (
    <div className="relative flex h-[78dvh] min-h-[440px] max-h-[960px] min-w-0 flex-col overflow-hidden rounded-xl bg-slate-950 sm:h-[calc(100dvh-240px)] sm:min-h-[480px]">
      <iframe
        title="3D Polarization Optical Path Simulator"
        src="/vendor/visuphy-polarization/polarization-embed.html"
        className="min-h-0 w-full flex-1 border-0"
        loading="eager"
        sandbox="allow-scripts allow-same-origin allow-downloads allow-forms allow-modals"
        onLoad={() => setIsLoading(false)}
      />
      {/* 首次访问要先下载约 5 MB 脚本，期间 iframe 是空的，容易被当成黑屏 */}
      {isLoading && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-white/70"
        >
          {t('common.loading')}
        </div>
      )}
    </div>
  )
}
