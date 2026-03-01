import React from 'react'
import { useI18n } from '../i18n'

export default function Home(){
  const { t } = useI18n();
  return (
    <div className="card">
      <h1>{t('common','homeTitle')}</h1>
	  {/* el home deberia ser el play directamente en mi opinion */}
      <p className="muted">{t('common','homeDesc')}</p>
    </div>
  )
}
