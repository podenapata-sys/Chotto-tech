import { Link } from 'react-router'
import { useI18n } from '../context/i18n'

export function NotFound() {
  const { t } = useI18n()
  return <div className="wrap py-16 text-center"><h1 className="section-title">{t('notFound.title')}</h1><p className="my-5 text-mute">{t('notFound.body')}</p><Link className="btn" to="/category/all">{t('cart.browse')}</Link></div>
}
