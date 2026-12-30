import { test, expect } from '@playwright/test'

for (const width of [375, 768, 1440]) {
  test('loads the bundled BNTA tree in the top left at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({width, height: 812})
    await page.goto('/')
    const tree = page.getByRole('img', { name: 'BNTA', exact: true })
    await expect(tree).toBeVisible()
    await expect(tree).toHaveJSProperty('naturalWidth', 225)
    expect(await tree.evaluate((node: HTMLImageElement) => node.currentSrc)).toBe(new URL('bnta-tree.png', page.url()).href)
    const bounds = await tree.boundingBox()
    if (!bounds) throw new Error('BNTA tree missing')
    expect(bounds.x).toBeLessThan(24)
    expect(bounds.y).toBeLessThan(24)
    expect(bounds.width).toBeGreaterThanOrEqual(30)
    await expect(page.getByRole('button', {name: 'Export', exact: true})).toBeInViewport()
  })
}

test('draws structured geometry and opens validated SVG export', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('#drawing-canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('Canvas not visible')
  const point = (x: number, y: number) => ({ x: box.x + x / 800 * box.width, y: box.y + y / 500 * box.height })
  const drag = async (a: {x:number,y:number}, b: {x:number,y:number}) => { await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:8});await page.mouse.up() }
  await page.locator('button[title="Rectangle (R)"]').click();await drag(point(100,100),point(240,210))
  await page.locator('button[title="Ellipse (O)"]').click();await drag(point(400,130),point(500,190))
  await page.locator('button[title="Cubic Bézier (B)"]').click()
  for(const [x,y] of [[120,340],[200,260],[300,410],[420,330]])await page.mouse.click(point(x,y).x,point(x,y).y)
  await page.locator('button[title="Polyline (N)"]').click()
  for(const [x,y] of [[560,150],[650,220],[590,300]])await page.mouse.click(point(x,y).x,point(x,y).y)
  await page.locator('g[aria-label="Finish polyline"]').click()
  await expect(page.locator('.status-tool')).toContainText('Polyline')
  await page.getByRole('button',{name:'Export',exact:true}).click()
  await expect(page.getByText('Geometry validation',{exact:true})).toBeVisible()
  await expect(page.getByText('All exportable geometry passed validation.')).toBeVisible()
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:/SVG vector/}).click()
  expect((await download).suggestedFilename()).toMatch(/\.svg$/)
})

test('mobile layout has no document overflow', async ({ page }) => {
  await page.setViewportSize({width:375,height:812})
  await page.goto('/')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(page.getByRole('button',{name:'Export',exact:true})).toBeVisible()
})
