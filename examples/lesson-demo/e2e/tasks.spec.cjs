const {test, expect} = require('@playwright/test');
test('真实用户新增、完成和删除任务', async ({page}) => {
  await page.goto('/');
  await page.getByLabel('新增任务').fill('浏览器验收任务');
  await page.getByRole('button', {name: '添加'}).click();
  const row = page.getByRole('listitem').filter({hasText:'浏览器验收任务'});
  await expect(row).toBeVisible();
  await row.getByRole('button', {name: '完成'}).click();
  await expect(row.getByRole('button', {name:'恢复'})).toBeVisible();
  await row.getByRole('button', {name:'删除'}).click();
  await expect(row).toHaveCount(0);
});
