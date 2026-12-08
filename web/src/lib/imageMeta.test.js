import { describe, expect, it } from 'vitest'
import { findAiLabel } from './imageMeta.js'

const bytes = (s) => new Uint8Array([0xff, 0xd8, 0x00, 0x91, ...new TextEncoder().encode(s), 0x00, 0xff, 0xd9])

describe('findAiLabel', () => {
  it('finds the IPTC "made by AI" tag and names the tool', () => {
    const r = findAiLabel(bytes('<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</x> claim_generator ChatGPT'))
    expect(r).toEqual({ edited: false, tool: 'OpenAI (ChatGPT / DALL·E / Sora)' })
  })

  it('marks AI-edited photos as edited', () => {
    expect(findAiLabel(bytes('digitalsourcetype/compositeWithTrainedAlgorithmicMedia'))).toEqual({ edited: true, tool: null })
    expect(findAiLabel(bytes('Edited with Google AI'))?.edited).toBe(true)
  })

  it('reads generator names from EXIF and PNG text', () => {
    expect(findAiLabel(bytes('Software\0Midjourney'))?.tool).toBe('Midjourney')
    expect(findAiLabel(bytes('parameters\0a cat\nSteps: 20, Sampler: Euler a, CFG scale: 7'))?.tool).toBe('Stable Diffusion')
    expect(findAiLabel(bytes('prompt\0{"3":{"class_type":"KSampler"}}'))?.tool).toBe('ComfyUI (Stable Diffusion)')
  })

  it('returns null for a plain camera photo', () => {
    expect(findAiLabel(bytes('Exif\0Apple iPhone 15 Software 17.2 Photo taken in Bangkok'))).toBeNull()
  })
})
