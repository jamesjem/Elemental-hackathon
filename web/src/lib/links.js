// Link checks. Older users can't judge a URL, so an unknown link must never come back "unsure".
//   strong  (red):    looks like a Thai bank/agency/courier but isn't its real site; site created very recently
//   caution (orange): unknown site, short link, odd TLD, raw IP address
// Everything except the domain-age lookup runs locally.

// Real sites of brands scammers copy most in Thailand. brand token → [name, real domains]
export const BRANDS = {
  pea: ['การไฟฟ้าส่วนภูมิภาค', ['pea.co.th']],
  mea: ['การไฟฟ้านครหลวง', ['mea.or.th']],
  pwa: ['การประปาส่วนภูมิภาค', ['pwa.co.th']],
  mwa: ['การประปานครหลวง', ['mwa.co.th']],
  egat: ['กฟผ.', ['egat.co.th']],
  kbank: ['ธนาคารกสิกรไทย', ['kasikornbank.com', 'kbank.co.th']],
  kasikorn: ['ธนาคารกสิกรไทย', ['kasikornbank.com']],
  kplus: ['ธนาคารกสิกรไทย', ['kasikornbank.com']],
  scb: ['ธนาคารไทยพาณิชย์', ['scb.co.th']],
  krungthai: ['ธนาคารกรุงไทย', ['krungthai.com']],
  ktb: ['ธนาคารกรุงไทย', ['krungthai.com']],
  paotang: ['เป๋าตัง (กรุงไทย)', ['krungthai.com']],
  bangkokbank: ['ธนาคารกรุงเทพ', ['bangkokbank.com']],
  krungsri: ['ธนาคารกรุงศรี', ['krungsri.com']],
  ttb: ['ธนาคารทีทีบี', ['ttbbank.com']],
  gsb: ['ธนาคารออมสิน', ['gsb.or.th']],
  baac: ['ธ.ก.ส.', ['baac.or.th']],
  ghbank: ['ธนาคารอาคารสงเคราะห์', ['ghbank.co.th']],
  revenue: ['กรมสรรพากร', ['rd.go.th']],
  thaipost: ['ไปรษณีย์ไทย', ['thailandpost.co.th', 'thaipost.co.th']],
  thailandpost: ['ไปรษณีย์ไทย', ['thailandpost.co.th']],
  kerry: ['Kerry Express', ['kerryexpress.com']],
  kerryexpress: ['Kerry Express', ['kerryexpress.com']],
  flashexpress: ['Flash Express', ['flashexpress.co.th', 'flashexpress.com']],
  lazada: ['Lazada', ['lazada.co.th', 'lazada.com']],
  shopee: ['Shopee', ['shopee.co.th', 'shopee.com']],
  police: ['ตำรวจ', ['police.go.th', 'thaipoliceonline.go.th']],
  aoc: ['ศูนย์ AOC 1441', []], // AOC has no website or LINE: any "aoc" link is fake
  dsi: ['กรมสอบสวนคดีพิเศษ', ['dsi.go.th']],
  nhso: ['สปสช.', ['nhso.go.th']],
}

// Sites that are fine to link to (exact domain or subdomain of it).
export const KNOWN = [
  ...Object.values(BRANDS).flatMap(([, d]) => d),
  'google.com', 'youtube.com', 'youtu.be', 'facebook.com', 'fb.watch', 'fb.com', 'line.me', 'tiktok.com',
  'instagram.com', 'x.com', 'twitter.com', 'wikipedia.org', 'apple.com', 'microsoft.com',
  'cofact.org', 'antifakenewscenter.com', 'sanook.com', 'bbc.com', 'bbc.co.uk', 'mgronline.com',
  'pptvhd36.com', 'amarintv.com', 'ch3plus.com', 'ch7.com', 'workpointtoday.com', 'prachachat.net',
  'bangkokpost.com', 'nationthailand.com', 'posttoday.com', 'thestandard.co', 'thaipbs.or.th',
  'jamesjem.github.io',
]
// Thai second-level domains that need documents to register.
export const TRUSTED_SUFFIX = /\.(go|ac|mi|or|co)\.th$/

export const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 'cutt.ly', 'shorturl.at', 'rb.gy', 'is.gd', 's.id', 't.ly', 'lnk.to', 't.co', 'ow.ly', 'shorturl.asia', 'tiny.cc', 'goo.gl', 'reurl.cc'])
export const ODD_TLD = /\.(xyz|top|cc|vip|shop|icu|club|live|site|online|buzz|win|bond|cfd|sbs|monster|rest|click|link|work|fun|store|asia|info|cyou|lol|pw|tk|ml|ga|cf|gq)$/

// Finds links with or without http(s):// ("pea-billpay.xyz/th"). Skips e-mail addresses and @line-ids.
const LINK = /(?<![@\w.-])(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}|\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?(?:\/[^\s<>"'”]*)?/gi

export const LINK_PATTERN = LINK

/** Registrable domain: last 2 labels, or 3 for Thai second-level domains (x.co.th). */
export function baseDomain(host) {
  const parts = host.split('.')
  return parts.slice(/\.(co|or|ac|go|in|mi|net)\.th$/.test(host) ? -3 : -2).join('.')
}

export function findLinks(text) {
  const out = []
  for (const m of text.matchAll(LINK)) {
    const host = m[1].toLowerCase().replace(/^www\./, '')
    // "ชม." or "1,250.00" are not links; a bare word needs a real-looking TLD
    if (!/[a-z]/.test(host.split('.').at(-1)) && !/^\d+(\.\d+){3}$/.test(host)) continue
    out.push({ raw: m[0], host, domain: baseDomain(host) })
  }
  return out
}

const isKnown = (host) => KNOWN.some((d) => host === d || host.endsWith(`.${d}`)) || TRUSTED_SUFFIX.test(host)

function fakeBrand(host) {
  const tokens = host.split(/[.\-_0-9]+/).filter(Boolean)
  for (const t of tokens) {
    const brand = BRANDS[t]
    if (!brand) continue
    const [name, real] = brand
    if (real.some((d) => host === d || host.endsWith(`.${d}`))) return null
    return { name, real: real[0] }
  }
  return null
}

/** Local link checks. Reasons are fixed per id where the LINE bot needs to rebuild them. */
export function linkRules(text) {
  const strong = []
  const caution = []
  const known = [] // well-known real sites: said plainly, but never a green "safe"
  const seen = new Set()
  const add = (list, rule) => {
    if (seen.has(rule.id)) return
    seen.add(rule.id)
    list.push(rule)
  }
  for (const { host } of findLinks(text.toLowerCase())) {
    const fake = fakeBrand(host)
    if (fake) {
      add(strong, {
        id: 'fake-brand-link',
        reason: fake.real
          ? `ลิงก์ปลอมเป็น${fake.name} เว็บจริงคือ ${fake.real}`
          : `ลิงก์อ้างเป็น${fake.name} ซึ่งไม่มีเว็บหรือ LINE ให้กด`,
      })
      continue
    }
    if (SHORTENERS.has(host)) add(caution, CAUTION.shortLink)
    else if (/^\d+(\.\d+){3}$/.test(host)) add(caution, CAUTION.ipLink)
    else if (ODD_TLD.test(host)) add(caution, CAUTION.oddDomain)
    else if (!isKnown(host)) add(caution, CAUTION.unknownLink)
    else add(known, { id: 'known-site', reason: `ลิงก์ไปเว็บ ${host} ซึ่งเป็นเว็บจริงที่รู้จัก แต่ยังต้องอ่านเนื้อหาให้ดี` })
  }
  return { strong, caution, known }
}

export const CAUTION = {
  shortLink: { id: 'short-link', reason: 'ลิงก์ย่อ ซ่อนว่าพาไปเว็บไหน อย่ากด' },
  ipLink: { id: 'ip-link', reason: 'ลิงก์เป็นตัวเลข ไม่ใช่ชื่อเว็บจริง อย่ากด' },
  oddDomain: { id: 'odd-domain', reason: 'ลิงก์ชื่อแปลก เว็บหลอกนิยมใช้ อย่ากด' },
  unknownLink: { id: 'unknown-link', reason: 'ลิงก์ไปเว็บที่ไม่รู้จัก ถ้าไม่แน่ใจ อย่ากด' },
}

const NEW_SITE_DAYS = 180

/**
 * Domain age from public registry data (RDAP, free, no key). Scam sites are usually days or weeks old.
 * Returns strong rules; any lookup failure just returns none.
 */
export async function linkAgeRules(text, { now = Date.now(), timeoutMs = 6000 } = {}) {
  const domains = [...new Set(findLinks(text.toLowerCase()).map((l) => l.domain))]
    .filter((d) => !isKnown(d) && !SHORTENERS.has(d) && !/^\d/.test(d))
    .slice(0, 3)
  const ages = await Promise.all(
    domains.map(async (d) => {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), timeoutMs)
      try {
        const res = await fetch(`https://rdap.org/domain/${d}`, { signal: ctrl.signal })
        if (!res.ok) return null
        const data = await res.json()
        const reg = data.events?.find((e) => e.eventAction === 'registration')?.eventDate
        return reg ? { d, days: Math.floor((now - Date.parse(reg)) / 86400000) } : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    }),
  )
  const young = ages.filter((a) => a && a.days >= 0 && a.days < NEW_SITE_DAYS).sort((a, b) => a.days - b.days)[0]
  if (!young) return []
  const when = young.days < 1 ? 'วันนี้' : young.days < 60 ? `${young.days} วันก่อน` : `${Math.round(young.days / 30)} เดือนก่อน`
  return [{ id: 'new-domain', reason: `เว็บ ${young.d} เพิ่งสร้างเมื่อ${when} เว็บหลอกมักเพิ่งสร้างใหม่` }]
}
