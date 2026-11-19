// Synthetic fixtures only. Only the named training scenarios may write their own rows.
export const LIST_DEMO_ROWS = [
  { id: '31000000-0000-4000-8000-000000000001', full_name: 'فروشگاه آفتاب', first_name: 'آفتاب', last_name: '', rank: 'A', system_code: 'CUS-101' },
  { id: '31000000-0000-4000-8000-000000000002', full_name: 'فروشگاه سپیدار', first_name: 'سپیدار', last_name: '', rank: 'B', system_code: 'CUS-102' },
  { id: '31000000-0000-4000-8000-000000000003', full_name: 'فروشگاه ارغوان', first_name: 'ارغوان', last_name: '', rank: 'B', system_code: 'CUS-103', is_locked: true },
];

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
    if (rpc === 'get_record_tags_map') { await json([]); return true; }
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
