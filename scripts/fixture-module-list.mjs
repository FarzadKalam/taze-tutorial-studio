// Synthetic fixtures only. Only the named training scenarios may write their own rows.
const tag = (suffix, title, color) => ({ id: `32000000-0000-4000-8000-${String(suffix).padStart(12, '0')}`, title, color });
const follow = tag(1, 'پیگیری', 'blue');
const repeat = tag(2, 'خرید دوره‌ای', 'green');
const review = tag(3, 'نیاز به بررسی', 'orange');
const cityPoints = {
  'مشهد': [36.30, 59.61], 'تهران': [35.69, 51.39], 'شیراز': [29.61, 52.53],
  'اصفهان': [32.65, 51.67], 'رشت': [37.28, 49.59],
};
const media = { image: '/tutorial-media/customer-sample.svg', pdf: '/tutorial-media/customer-sample.pdf' };
const samples = [
  ['فروشگاه آفتاب', 'آفتاب', 'gold', 'مشهد', null, 'image', [follow], false, false],
  ['فروشگاه سپیدار', 'سپیدار', 'silver', 'تهران', 'نشانی آموزشی سپیدار', null, [], false, true],
  ['فروشگاه ارغوان', 'ارغوان', 'vip', 'شیراز', 'نشانی آموزشی ارغوان', 'pdf', [review], true, true],
  ['گالری زیتون', 'زیتون', 'gold', 'مشهد', 'نشانی آموزشی زیتون', 'pdf', [repeat], false, true],
  ['فروشگاه شبنم', 'شبنم', 'normal', 'رشت', null, null, [], false, false],
  ['بازرگانی نارون', 'نارون', 'silver', 'اصفهان', 'نشانی آموزشی نارون', 'image', [repeat], true, true],
  ['مرکز خرید کاج', 'کاج', 'gold', 'مشهد', 'نشانی آموزشی کاج', 'image', [follow, repeat], false, true],
  ['فروشگاه ماهور', 'ماهور', 'normal', 'تهران', null, null, [review], false, false],
  ['تجهیزات بهار', 'بهار', 'silver', 'شیراز', 'نشانی آموزشی بهار', null, [], false, true],
  ['کارگاه آبان', 'آبان', 'gold', 'اصفهان', 'نشانی آموزشی آبان', 'pdf', [follow], false, true],
  ['شرکت آسمان', 'آسمان', 'vip', 'تهران', 'نشانی آموزشی آسمان', 'image', [repeat], true, true],
  ['نمایندگی ساحل', 'ساحل', 'normal', 'رشت', null, null, [], false, false],
  ['تجارت رادمان', 'رادمان', 'silver', 'مشهد', 'نشانی آموزشی رادمان', 'pdf', [review], false, true],
  ['فروشگاه چنار', 'چنار', 'normal', 'شیراز', null, 'image', [], false, true],
  ['فروشگاه چنار · نمونهٔ مشابه', 'چنار', 'normal', 'شیراز', null, null, [review], false, false],
];
export const LIST_DEMO_ROWS = samples.map(([full_name, first_name, rank, city, address, attachment, tags, is_locked, hasLocation], index) => {
  const [lat, lng] = cityPoints[city];
  return {
    id: `31000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    full_name, first_name, last_name: index % 4 === 0 ? 'نمونه' : null, rank, city, address,
    business_name: address ? full_name : null, industry: address ? 'فروش و خدمات آموزشی' : null,
    email: address ? `customer-${index + 1}@example.invalid` : null,
    is_locked, tags, system_code: `CUS-${101 + index}`, image_url: media[attachment] || null,
    attachment, location: hasLocation ? { lat: lat + index * 0.001, lng: lng + index * 0.001 } : null,
  };
});

export function createRecordListResponses(demo, calls) {
  const roleId = '21000000-0000-4000-8000-000000000001';
  const role = { id: roleId, org_id: demo.org, title: 'مدیر محیط آموزشی', permissions: { customers: { view: true, edit: true, create: true, record_scope: 'all' } } };
  const rows = LIST_DEMO_ROWS.map(row => ({ ...row, org_id: demo.org, person_type: 'real', created_at: '2026-11-02T10:00:00.000Z' }));
  return async (route, url, json) => {
    const request = route.request();
    const method = request.method();
    const object = request.headers().accept?.includes('object');
    const rpc = url.pathname.startsWith('/rest/v1/rpc/') ? url.pathname.split('/').at(-1) : null;
    if (rpc === 'get_current_organization_context') {
      await json({ org_id: demo.org, role_id: roleId, role: 'admin', is_active: true, permissions: role.permissions, role_name: role.title });
      return true;
    }
    if (rpc === 'get_record_lock_map') {
      const args = request.postDataJSON();
      await json(rows.filter(row => row.is_locked && args?.p_module_id === 'customers' && args?.p_record_ids?.includes(row.id))
        .map(row => ({ record_id: row.id, module_id: 'customers', locked_at: row.created_at, locked_by: demo.user, source_type: 'manual' })));
      return true;
    }
    if (rpc === 'get_record_tags_map') {
      const args = request.postDataJSON();
      await json(rows.filter(row => row.tags.length && args?.p_module_id === 'customers' && args?.p_record_ids?.includes(row.id))
        .map(row => ({ record_id: row.id, tags: row.tags })));
      return true;
    }
    if (url.pathname === '/rest/v1/record_tags' && method === 'GET') {
      const recordId = url.searchParams.get('record_id')?.replace(/^eq\./, '');
      await json(rows.filter(row => row.id === recordId).flatMap(row => row.tags.map(tags => ({ record_id: row.id, tags }))));
      return true;
    }
    if (url.pathname === '/rest/v1/record_files' && method === 'GET') {
      const recordId = url.searchParams.get('record_id')?.replace(/^eq\./, '');
      await json(rows.filter(row => row.attachment && row.id === recordId).map(row => ({
        record_id: row.id, module_id: 'customers', file_url: row.image_url,
        file_name: row.attachment === 'pdf' ? 'customer-sample.pdf' : 'customer-sample.svg',
        file_type: row.attachment === 'pdf' ? 'file' : 'image',
        mime_type: row.attachment === 'pdf' ? 'application/pdf' : 'image/svg+xml',
      })));
      return true;
    }
    if (['current_org_has_plan_module', 'current_org_has_plan_feature'].includes(rpc)) { await json(true); return true; }
    if (['list_organization_members', 'get_org_module_settings', 'get_cms_contextual_tutorial_posts', 'get_process_runtime_batch_for_records', 'get_process_runtime_tasks_for_record'].includes(rpc)) { await json([]); return true; }
    if (url.pathname === '/rest/v1/org_roles') { await json(object ? role : [role]); return true; }
    if (url.pathname === '/rest/v1/customers') {
      const id = url.searchParams.get('id');
      const filter = url.searchParams.get('or') || '';
      const query = filter.match(/(?:ilike|like)\.[%*]([^%*]+)[%*]/)?.[1];
      const match = rows.filter(row => (!id?.startsWith('eq.') || row.id === id.slice(3)) && (!query || row.full_name.includes(query)));
      if (method === 'PATCH') {
        const next = request.postDataJSON();
        const target = match.length === 1 && match[0];
        if (!target || target.is_locked || url.searchParams.get('org_id') !== 'eq.' + demo.org
          || Object.keys(next).some(key => !['full_name', 'business_name'].includes(key))) return false;
        Object.assign(target, next);
        calls.push({ kind: 'edit-training-field', keys: Object.keys(next) });
        await json(object ? target : [target]);
        return true;
      }
      if (method !== 'GET' && method !== 'HEAD') return false;
      const total = match.length;
      const headers = { 'content-range': total ? `0-${total - 1}/${total}` : '*/0' };
      if (method === 'HEAD') await route.fulfill({ status: 200, headers });
      else await json(object ? match[0] ?? null : match, headers);
      return true;
    }
    if (['/rest/v1/changelogs', '/rest/v1/activity_logs', '/rest/v1/record_activities', '/rest/v1/record_change_logs'].includes(url.pathname) && method === 'POST') {
      await json(object ? {} : []); return true;
    }
    return false;
  };
}

export const fixtureMedia = new Map([
  ['/tutorial-media/customer-sample.svg', { contentType: 'image/svg+xml', body: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"تصویر نمونه آموزشی\"><rect width=\"320\" height=\"200\" rx=\"20\" fill=\"#f1e9de\"/><path fill=\"#70503e\" d=\"M78 82h164v91H78z\"/><path fill=\"#b86e57\" d=\"M70 84l19-35h142l19 35z\"/><path fill=\"#f8dfad\" d=\"M100 101h57v43h-57zm73 0h42v72h-42z\"/><circle fill=\"#eac38a\" cx=\"260\" cy=\"40\" r=\"15\"/></svg>" }],
  ['/tutorial-media/customer-sample.pdf', { contentType: 'application/pdf', body: "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 320 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n5 0 obj\n<< /Length 64 >>\nstream\nBT /F1 17 Tf 36 122 Td (Training attachment - Sample only) Tj ET\nendstream\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000311 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n425\n%%EOF\n" }],
]);
