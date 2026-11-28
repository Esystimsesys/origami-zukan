import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const icon = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icon-512.png')

// 元サイトの画像やフォントは読みに行かず、アプリだけを確かめる
async function offline(page: Page) {
  await page.route(/^https:\/\//, (route) => route.abort())
}

test.beforeEach(async ({ page }) => {
  await offline(page)
})

test('むしを選んで、★・つくった・しゃしんを記録し、マイライブラリとしゃしんに並ぶ', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: /^むし/ }).click()
  await expect(page.getByRole('heading', { name: 'むし' })).toBeVisible()

  await page.locator('.card-link').first().click()
  const name = (await page.locator('.hero h1').textContent())!
  await page.getByRole('button', { name: 'おきにいり' }).click()
  await expect(page.getByRole('button', { name: 'おきにいり' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'つくった！' }).click()
  await expect(page.getByRole('button', { name: 'きょう つくった！' })).toBeDisabled()
  await page.getByTestId('photo-input').setInputFiles(icon)
  await expect(page.getByRole('button', { name: 'しゃしんを ひらく' })).toHaveCount(1)

  await page.getByRole('link', { name: 'マイライブラリ' }).click()
  await expect(page.getByRole('button', { name: /★ おきにいり 1/ })).toBeVisible()
  await expect(page.locator('.card')).toHaveCount(1)
  await expect(page.locator('.card .rib')).toHaveText('✓ つくった')

  await page.getByRole('link', { name: 'しゃしん', exact: true }).click()
  await expect(page.getByRole('button', { name: `${name} の しゃしん` })).toBeVisible()

  // 再読み込みしても端末内に残っている
  await page.reload()
  await expect(page.locator('.pic')).toHaveCount(1)
})

test('一覧の ☆ で おきにいりにでき、マイライブラリに あつまる', async ({ page }) => {
  await page.goto('./library')
  await expect(page.getByText('さくひんの ☆ を おすと ここに あつまるよ')).toBeVisible()

  await page.goto('./nakama/kyoryu')
  const star = page.locator('.card-fav').nth(1)
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await expect(star).toHaveText('★')

  await page.getByRole('link', { name: 'マイライブラリ' }).click()
  await page.getByRole('button', { name: /★ おきにいり 1/ }).click()
  await expect(page.locator('.card')).toHaveCount(1)
  await page.getByRole('button', { name: /✓ つくった 0/ }).click()
  await expect(page.getByText('さくひんの「つくった！」を おすと ここに あつまるよ')).toBeVisible()

  // マイライブラリでも外せる
  await page.getByRole('button', { name: /ぜんぶ/ }).click()
  await page.locator('.card-fav').click()
  await expect(page.locator('.card')).toHaveCount(0)
})

test('ほぞんしたファイルを よみこむと、記録と写真がもどる', async ({ page, browser }) => {
  await page.goto('./w/oc-insect-hercules')
  await page.getByRole('button', { name: 'つくった！' }).click()
  await page.getByTestId('photo-input').setInputFiles(icon)
  await expect(page.locator('.ph')).toHaveCount(1)

  await page.goto('./hozon')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'ファイルに ほぞんする' }).click()
  const file = await (await download).path()
  expect(JSON.parse(await readFile(file, 'utf8')).photos).toHaveLength(1)

  // まっさらな別の端末に見立てて読み込む
  const fresh = await browser.newPage()
  await offline(fresh)
  await fresh.goto('./hozon')
  await fresh.locator('input[type=file]').setInputFiles(file)
  await expect(fresh.getByRole('status')).toContainText('きろく 1こ、あたらしい しゃしん 1まい')
  await fresh.goto('./library')
  await expect(fresh.locator('.card')).toHaveCount(1)
  await fresh.close()
})

test('なまえで さがせて、かんたんで しぼれる', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('searchbox', { name: 'なまえで さがす' }).fill('てぃらのさうるす')
  await page.keyboard.press('Enter')
  await expect(page.getByText(/「てぃらのさうるす」 \d+こ/)).toBeVisible()
  expect(await page.locator('.card').count()).toBeGreaterThan(3)

  await page.goto('./nakama/kyoryu')
  const label = (await page.getByRole('button', { name: /^かんたん/ }).textContent())!
  const easy = Number(label.match(/\d+/)![0])
  await expect(page.locator('.card')).not.toHaveCount(easy)
  await page.getByRole('button', { name: /^かんたん/ }).click()
  await expect(page.locator('.card')).toHaveCount(easy)
})

test('画面の横はみ出しがない', async ({ page }) => {
  for (const url of ['./', './nakama/mushi', './w/oc-insect-hercules', './library', './photos', './hozon']) {
    await page.goto(url)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, url).toBeLessThanOrEqual(0)
  }
})

test('ずかんから消えた作品の記録も、マイライブラリと作品ページで見られる', async ({ page }) => {
  await page.goto('./')
  // 以前の版で記録した、いまのデータに無い作品の記録を入れておく
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('origami-zukan', 1)
        req.onsuccess = () => {
          const tx = req.result.transaction('records', 'readwrite')
          tx.objectStore('records').put({ workId: 'yt-gone', favorite: true, madeDates: ['2026-11-01'], updatedAt: 1, title: 'きえた きょうりゅう' })
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error)
        }
        req.onerror = () => reject(req.error)
      }),
  )
  await page.goto('./library')
  await expect(page.locator('.card-name')).toHaveText(['きえた きょうりゅう'])
  await page.locator('.card-link').click()
  await expect(page.getByRole('heading', { name: 'きえた きょうりゅう' })).toBeVisible()
  await expect(page.getByText('いまの ずかんには ない さくひん')).toBeVisible()
  await expect(page.getByRole('button', { name: '11/1 の きろくを けす' })).toBeVisible()
})
