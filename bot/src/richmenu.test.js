import { describe, expect, it } from 'vitest'
import { MENUS, richMenuBody } from './richmenu.js'
import { commandOf } from './commands.js'

describe('rich menus', () => {
  for (const [key, menu] of Object.entries(MENUS)) {
    it(`${key}: tap areas cover the whole picture and follow LINE limits`, () => {
      const body = richMenuBody(menu)
      expect(body.size).toEqual({ width: 2500, height: menu.height })
      expect(body.chatBarText.length).toBeLessThanOrEqual(14) // LINE limit
      const area = body.areas.reduce((n, a) => n + a.bounds.width * a.bounds.height, 0)
      expect(area).toBe(2500 * menu.height)
      for (const a of body.areas) expect(a.action.label.length).toBeLessThanOrEqual(20)
    })
  }

  it('main menu buttons send words bot 1 understands', () => {
    const texts = richMenuBody(MENUS.main).areas.filter((a) => a.action.type === 'message').map((a) => a.action.text)
    expect(texts.map(commandOf)).toEqual(['help', 'dailyNow', 'dailyOn', 'family'])
  })
})
