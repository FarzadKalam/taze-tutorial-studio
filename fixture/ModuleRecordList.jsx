import React from 'react';
import { Refine } from '@product/node_modules/@refinedev/core';
import { dataProvider } from '@product/node_modules/@refinedev/supabase';
import { Route, Routes } from '@product/node_modules/react-router-dom';
import ModuleList from '@product/pages/ModuleList_Refine';
import ModuleShow from '@product/pages/ModuleShow';
import { supabase } from '@product/supabaseClient';

export default function ModuleRecordList() {
  return <Refine dataProvider={dataProvider(supabase)} options={{ disableTelemetry: true }} resources={[
    { name: 'customers', list: '/customers', show: '/customers/:id' },
  ]}>
    <Routes>
      <Route path="/customers" element={<ModuleList moduleIdOverride="customers" storageKeySuffix="tutorial" />} />
      <Route path="/:moduleId/:id" element={<ModuleShow />} />
    </Routes>
  </Refine>;
}
