import { useI18n } from '../context/i18n'

const bn: Record<string, string> = { piece: 'পিস', metre: 'মিটার', sheet: 'শিট', drum: 'ড্রাম', set: 'সেট' }

/** "per metre" / "প্রতি মিটার". Units not in the list are shown as written in products.json. */
export function Unit({ unit }: { unit: string }) {
  const { lang } = useI18n()
  return <>{lang === 'bn' ? `প্রতি ${bn[unit] ?? unit}` : `per ${unit}`}</>
}
