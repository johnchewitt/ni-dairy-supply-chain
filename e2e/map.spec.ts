import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import type GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import type Point from '@arcgis/core/geometry/Point.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

const farms = JSON.parse(readFileSync('public/data/farms.json', 'utf8')).rows as [string, number, number][];
const drawn = (page: Page) => expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await drawn(page);
}

test('clicking a farm opens a popup that says it is synthetic', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  // Zoom to one farm so the click cannot land on a neighbour.
  const [id, lat, lon] = farms[0]!;
  const point = await page.evaluate(async ([latitude, longitude]) => {
    const view = window.__demoView!;
    await view.goTo({ center: [longitude!, latitude!], zoom: 16 }, { animate: false });
    // The requested point is now the centre of the unpadded part of the view.
    const screen = view.toScreen(view.center!)!;
    const box = view.container!.getBoundingClientRect();
    return { x: box.x + screen.x, y: box.y + screen.y };
  }, [lat, lon]);
  // The farm can only be clicked once it has been redrawn at the new zoom.
  await expect(async () => {
    await page.mouse.click(point.x, point.y);
    await expect(page.getByText(`${id} (synthetic)`).first()).toBeVisible({ timeout: 3000 });
  }).toPass();
  await expect(page.locator('dt', { hasText: 'Collection site' }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('switching basemap keeps the same view and layers', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  // Remember the view outside it: adding a property to an ArcGIS view itself breaks its workers.
  await page.evaluate(() => Object.assign(window, { firstView: window.__demoView }));
  for (const id of ['osm', 'satellite', 'hybrid', 'gray-vector', 'dark-gray-vector']) {
    await page.getByLabel('Basemap').selectOption(id);
    await expect.poll(() => page.evaluate(() => window.__demoView!.map!.basemap!.id)).toBe(id);
    // Three layers, plus site names when Esri's font server is reachable.
    const state = await page.evaluate(() => ({ same: (window as { firstView?: unknown }).firstView === window.__demoView, layers: window.__demoView!.map!.layers.length }));
    expect(state.same).toBe(true);
    expect([3, 4]).toContain(state.layers);
  }
  await expect(page.locator('.map-notice')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a data failure shows Retry, leaves the app usable and recovers', async ({ page }) => {
  await page.route('**/data/farms.json', (route) => route.fulfill({ status: 500, body: '' }));
  await page.goto('/');
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('The server could not send the farm data (HTTP 500)');
  await expect(page.getByTestId('panel-filters')).toBeVisible();
  await page.unroute('**/data/farms.json');
  await alert.getByRole('button').click();
  await drawn(page);
});

test('basemap picker is usable on a phone', async ({ page }) => {
  await open(page, 390);
  await expect(page.getByLabel('Basemap')).toBeInViewport({ ratio: 1 });
  await page.getByLabel('Basemap').selectOption('satellite');
  await expect.poll(() => page.evaluate(() => window.__demoView!.map!.basemap!.id)).toBe('satellite');
});

const position = (page: Page) =>
  page.evaluate(() => {
    const view = window.__demoView!;
    return [view.center!.longitude!.toFixed(3), view.center!.latitude!.toFixed(3), Math.round(view.scale)].join(' ');
  });

test('the map stays where the user left it', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.__demoView!.goTo({ center: [-7.6, 54.35], scale: 288895 }, { animate: false }));
  const left = await position(page);
  for (const name of ['Filters', 'Insights', 'Filters']) await page.getByRole('button', { name, exact: true }).first().click();
  for (const id of ['osm', 'satellite']) {
    await page.getByLabel('Basemap').selectOption(id);
    await expect.poll(() => page.evaluate(() => window.__demoView!.map!.basemap!.id)).toBe(id);
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  // Give a late re-centre the chance to happen before comparing.
  await page.waitForTimeout(2000);
  expect(await position(page)).toBe(left);
});

test('margins and zoom buttons follow the window size', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect.poll(() => page.evaluate(() => window.__demoView!.padding.right)).toBe(284);
  const zoom = (await page.locator('arcgis-zoom').boundingBox())!;
  const picker = (await page.locator('.basemap-picker').boundingBox())!;
  const apart = zoom.x + zoom.width <= picker.x || zoom.x >= picker.x + picker.width || zoom.y + zoom.height <= picker.y || zoom.y >= picker.y + picker.height;
  expect(apart).toBe(true);
});

test('map controls step aside for a popup on a phone', async ({ page }) => {
  await open(page, 390);
  const [, lat, lon] = farms[0]!;
  const point = await page.evaluate(async ([latitude, longitude]) => {
    const view = window.__demoView!;
    await view.goTo({ center: [longitude!, latitude!], scale: 9000 }, { animate: false });
    const screen = view.toScreen(view.center!)!;
    const box = view.container!.getBoundingClientRect();
    return { x: box.x + screen.x, y: box.y + screen.y };
  }, [lat, lon]);
  await expect(async () => {
    await page.mouse.click(point.x, point.y);
    await expect(page.locator('.map-root')).toHaveAttribute('data-popup', 'true', { timeout: 3000 });
  }).toPass();
  await expect(page.locator('.basemap-picker')).toBeHidden();
  await expect(page.locator('arcgis-zoom')).toBeHidden();
  await page.evaluate(() => window.__demoView!.closePopup());
  await expect(page.locator('.basemap-picker')).toBeVisible();
});

test('site names wait until there is room for them', async ({ page }) => {
  await open(page, 390);
  const shown = () => page.evaluate(() => {
    const names = window.__demoView!.allLayerViews.find((view) => view.layer.title === 'Processor site names');
    return names ? !names.suspended : null;
  });
  test.skip((await shown()) === null, 'Esri font server unreachable, so names are left off');
  expect(await shown()).toBe(false);
  await page.evaluate(() => window.__demoView!.goTo({ scale: 1_000_000 }, { animate: false }));
  await expect.poll(shown).toBe(true);
});

test('a basemap whose tiles fail is refused and the last one stays', async ({ page, context }) => {
  await open(page);
  await context.route(/openstreetmap\.org/, (route) => route.abort());
  await page.getByLabel('Basemap').selectOption('osm');
  await expect(page.locator('.map-notice')).toContainText('OpenStreetMap could not be loaded');
  await expect(page.getByLabel('Basemap')).toHaveValue('dark-gray-vector');
});

test('farms still show when the first basemap cannot load', async ({ page, context }) => {
  await context.route(/basemaps\.arcgis\.com/, (route) => route.abort());
  await page.goto('/');
  await drawn(page);
  await expect(page.locator('.map-notice')).toContainText('Dark grey could not be loaded');
});

test('says the map is unavailable when the farms cannot be drawn', async ({ page, context }) => {
  await context.route(/js\.arcgis\.com/, (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Map unavailable', { timeout: 60_000 });
});

test('zoom levels are there before any basemap, so zooming never depends on it', async ({ page, context }) => {
  await context.route(/basemaps\.arcgis\.com/, (route) => route.abort());
  await page.goto('/');
  await drawn(page);
  await page.evaluate(() => window.__demoView!.goTo({ zoom: 12 }, { animate: false }));
  expect(await page.evaluate(() => window.__demoView!.zoom)).toBe(12);
});

test('side panels leave the map credits in view', async ({ page }) => {
  for (const width of [1440, 1024]) {
    await open(page, width);
    const credits = (await page.locator('.esri-view-attribution').boundingBox())!;
    for (const panel of ['.panel--filters', '.panel--insights']) {
      const box = (await page.locator(panel).boundingBox())!;
      expect(box.y + box.height, `${panel} at ${width}`).toBeLessThanOrEqual(credits.y);
    }
  }
});

/** The groups on screen now, with where each one is on the page. */
const groups = (page: Page) =>
  page.evaluate(async () => {
    const view = window.__demoView!;
    const layer = view.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)')!;
    const layerView = (await view.whenLayerView(layer)) as unknown as FeatureLayerView;
    const box = view.container!.getBoundingClientRect();
    const sites = view.map!.layers.find((l) => l.title === 'Processor sites') as unknown as GraphicsLayer;
    const sitePoints = sites.graphics.toArray().map((g) => view.toScreen(g.geometry as Point)!);
    const { features } = await layerView.queryAggregates();
    return features.map((f) => {
      const at = view.toScreen(f.geometry as Point)!;
      return {
        farms: Number(f.attributes.farm_total),
        x: box.x + at.x,
        y: box.y + at.y,
        clear: sitePoints.every((s) => Math.hypot(s.x - at.x, s.y - at.y) > 45),
      };
    });
  });
const total = (list: { farms: number }[]) => list.reduce((sum, g) => sum + g.farms, 0);
const grouping = (page: Page) =>
  page.evaluate(() => (window.__demoView!.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)') as unknown as FeatureLayer).featureReduction?.type ?? 'none');

/** Pixels the farm layer alone paints green or cyan. Groups that are counted but never drawn give none. */
const painted = (page: Page) =>
  page.evaluate(async () => {
    const view = window.__demoView!;
    const layer = view.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)')!;
    // ArcGIS can throw while symbols are still arriving, so that counts as nothing painted yet.
    const shot = await view.takeScreenshot({ layers: [layer] }).catch(() => null);
    if (!shot) return 0;
    const { data } = shot;
    let count = 0;
    for (let i = 0; i < data.data.length; i += 4) {
      if (data.data[i]! < 100 && data.data[i + 1]! > 180 && data.data[i + 3]! > 200) count++;
    }
    return count;
  });

test('farms are grouped at the start, and every farm is in a group', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await expect(page.getByLabel('Group farms')).toBeChecked();
  await expect.poll(async () => total(await groups(page))).toBe(3048);
  expect((await groups(page)).length).toBeLessThan(150);
  await expect.poll(() => painted(page)).toBeGreaterThan(5000);
  await page.getByLabel('Group farms').uncheck();
  await expect.poll(() => grouping(page)).toBe('none');
  await page.getByLabel('Group farms').check();
  await expect.poll(() => grouping(page)).toBe('cluster');
  await expect.poll(async () => total(await groups(page))).toBe(3048);
  expect(errors).toEqual([]);
});

test('clicking a group summarises its farms and says they are synthetic', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await page.getByTestId('show-map').click();
  await expect.poll(async () => total(await groups(page))).toBe(3048);
  const group = (await groups(page)).filter((g) => g.clear && g.farms > 1).sort((a, b) => b.farms - a.farms)[0]!;
  const title = `${group.farms.toLocaleString('en-GB')} farms (synthetic)`;
  await expect(async () => {
    await page.mouse.click(group.x, group.y);
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 3000 });
  }).toPass();
  await expect(page.locator('dt', { hasText: 'Lakeland Dairies' }).first()).toBeVisible();
  await expect(page.locator('dt', { hasText: 'Milk a year' }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('says why when the browser cannot draw the map, instead of loading for ever', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
      return type === 'webgl2' ? null : real.call(this, type, options);
    } as typeof real;
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('WebGL 2');
  await expect(page.locator('arcgis-map')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('the map settings bar stays clear of the zoom buttons on narrow phones', async ({ page }) => {
  await open(page, 390);
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(async () => {
      const bar = (await page.locator('.basemap-picker').boundingBox())!;
      const zoom = (await page.locator('arcgis-zoom').boundingBox())!;
      expect(bar.x + bar.width).toBeLessThanOrEqual(zoom.x);
    }).toPass({ timeout: 10_000 });
    await expect(page.getByLabel('Basemap')).toBeInViewport({ ratio: 1 });
    await expect(page.getByLabel('Group farms')).toBeInViewport({ ratio: 1 });
  }
});
