import { useEffect, useMemo, useState } from 'react'
import { brandOnly, loadCardIdentifier, onlyDigits, withIssuer, type CardIdentifier, type CardIssuer, type CardOverrides } from '../card-id'

const NONE: CardIssuer[] = []

/**
 * Identifies the card while the person types. Everything happens in the browser: the number never leaves the page.
 * The base is only downloaded on the first digit; until then (or if it fails) the network comes from the prefix rules.
 * `correctIssuer` changes the bank by hand and holds until the first 6 digits change.
 * `overrides`: your own table by 8 or 6 digits. Declare it outside the component.
 */
export function useCardIdentity(number: string, overrides?: CardOverrides) {
  const [identify, setIdentify] = useState<CardIdentifier | null>(null)
  const [fix, setFix] = useState<{ bin: string; issuer: CardIssuer } | null>(null)
  const digits = onlyDigits(number)
  const bin = digits.slice(0, 6)
  const started = digits.length > 0

  useEffect(() => {
    if (!started) return
    let alive = true
    loadCardIdentifier().then((fn) => { if (alive) setIdentify(() => fn) }, () => {})
    return () => { alive = false }
  }, [started])

  // Only the first 8 digits matter.
  const prefix = digits.slice(0, 8)
  const identity = useMemo(() => {
    const found = identify ? identify(prefix, overrides) : brandOnly(prefix)
    return fix && fix.bin === prefix.slice(0, 6) ? withIssuer(found, fix.issuer) : found
  }, [identify, prefix, overrides, fix])

  return {
    identity,
    issuers: identify?.issuers ?? NONE,
    /** There are enough digits to look up the bank. */
    ready: !!identify && bin.length === 6,
    corrected: !!fix && fix.bin === bin,
    correctIssuer: (issuer: CardIssuer | null) => setFix(issuer && bin.length === 6 ? { bin, issuer } : null),
  }
}
